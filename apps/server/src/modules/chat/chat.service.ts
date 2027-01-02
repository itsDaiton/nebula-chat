import { randomUUID } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { getModel } from '@nebula-chat/contracts';
import type { DirectReplyJob, ResolvedParameters } from '@nebula-chat/contracts';
import { ConflictError, ModelRetiredError, PayloadTooLargeError } from '@nebula-chat/errors';
import type { DbTransaction } from '@nebula-chat/db';
import { db } from '@server/db';
import { isMetered } from '@server/modules/chat/allowance/messages.service';
import { parametersForReply } from '@server/modules/chat/chat.parameters';
import type { ChatUser, SendMessageDTO, SentMessage } from '@server/modules/chat/chat.types';
import { liveService } from '@server/modules/live/live.service';
import { messageService } from '@server/modules/message/message.service';
import { mockSessionService } from '@server/modules/mockSession/mockSession.service';
import { replyProvidersOf, selectOwnKeys } from '@server/modules/ownKey/ownKey.selection';
import { runService } from '@server/modules/run/run.service';
import { streamService } from '@server/modules/stream/stream.service';
import { sessionService } from '@server/modules/session/session.service';
import { userService } from '@server/modules/user/user.service';
import { removeClarifyingQuestionTimeout } from '@server/queue/clarifyingQuestionTimeout';
import { enqueueDirectReply } from '@server/queue/directReply';
import { enqueueRun } from '@server/queue/run';
import { exceedsTokens } from '@server/utils/exceedsTokens';
import { orNotFound } from '@server/utils/orNotFound';
import type { RequestLogger } from '@server/utils/http/requestLogger';

const MAX_PROMPT_TOKENS = 2000;

const assertWithinTokenLimit = (content: string): void => {
  if (exceedsTokens(content, MAX_PROMPT_TOKENS)) {
    throw new PayloadTooLargeError(
      `User message exceeds token limit. Maximum allowed is ${MAX_PROMPT_TOKENS} tokens.`,
    );
  }
};

// A Retired model stays in the catalog for history only: no Session is bound to it and no reply calls it.
const assertNotRetired = (model: string): void => {
  if (getModel(model).retired) throw new ModelRetiredError(model);
};

/** The reply a sent Message gets: a Direct reply, a new Run, or the waiting Run it answers. */
type ReplyPlan =
  | { kind: 'direct'; parameters: ResolvedParameters }
  | { kind: 'run'; runId: string }
  | { kind: 'resume'; run: { id: string; messageId: string; questionMessageId: string | null } };

/** The Message to reply to: the waiting Run's answer, the stored prompt a regeneration reopens, or a new Message. */
const storePromptTx = async (
  tx: DbTransaction,
  sessionId: string,
  { content, regenerateMessageId }: SendMessageDTO,
  waiting: { id: string } | null,
): Promise<{ id: string }> => {
  const message = { sessionId, role: 'user' as const, content };
  if (waiting) return messageService.createTx(tx, { ...message, runId: waiting.id });
  // Matched by id: a prompt that never arrived must not reopen an earlier one with the same text.
  const reopened = regenerateMessageId
    ? await messageService.reopenPromptTx(tx, sessionId, {
        messageId: regenerateMessageId,
        content,
      })
    : null;
  return reopened ?? messageService.createTx(tx, message);
};

/** What the transaction decided: the stored Message, the reply it gets and the providers that reply calls. */
const persistMessage = (
  sessionId: string,
  userId: string,
  input: SendMessageDTO,
  metered: boolean,
) =>
  db.transaction(async (tx: DbTransaction) => {
    // Owner-scoped (ADR-0010 §2): another user's Session reads as absent.
    const session = orNotFound(
      await sessionService.findOwned(sessionId, userId, tx),
      'Session',
      sessionId,
    );
    if (session.archivedAt) {
      throw new ConflictError('This Session is archived. Restore it before sending a Message.');
    }
    const mock = mockSessionService.isMockReply(session);
    // The next Message answers a Run waiting on its question, whatever its mode. Claiming the Run and
    // saving the answer share this transaction, so the timeout job and the answer settle it once.
    const waiting = await runService.claimWaitingTx(tx, sessionId, userId);
    const model = input.model ?? session.model;
    const changesModel = model !== session.model;
    const isDirect = session.replyMode === 'direct';
    // Only a Direct reply calls the Session's Model; a Run calls its Agents' (a throw rolls back the claim).
    const callsModel = isDirect && !waiting;
    if (changesModel) assertNotRetired(model);
    // Refuses a Model closed to the User too: a Premium one to a Metered user, or a Retired one the Session is still on.
    const parameters = callsModel ? parametersForReply(model, input.parameters, metered) : null;
    // The Model is set per Session (GLOSSARY.md); the picker changes it for this and later replies.
    if (changesModel) await sessionService.setModelTx(tx, sessionId, model);
    // Kept as asked, not as resolved, so an unset one still reads as the Model's default.
    if (parameters && !isDeepStrictEqual(input.parameters, session.parameters)) {
      await sessionService.setParametersTx(tx, sessionId, input.parameters);
    }
    const message = await storePromptTx(tx, sessionId, input, waiting);
    const providers = replyProvidersOf(session, input.model, waiting !== null);
    const planReply = async (): Promise<ReplyPlan> => {
      if (waiting) return { kind: 'resume', run: waiting };
      if (parameters) return { kind: 'direct', parameters };
      const run = await runService.createTx(tx, { userId, sessionId, messageId: message.id });
      return { kind: 'run', runId: run.id };
    };
    return { messageId: message.id, reply: await planReply(), providers, mock };
  });

/** Enqueues the job that writes the planned reply. */
const enqueueReply = async (
  reply: ReplyPlan,
  job: Omit<DirectReplyJob, 'parameters' | 'regenerate'>,
  regenerate: boolean,
  logger: RequestLogger,
): Promise<SentMessage> => {
  const { messageId, streamId } = job;
  switch (reply.kind) {
    case 'direct':
      await enqueueDirectReply(
        { ...job, parameters: reply.parameters, ...(regenerate && { regenerate }) },
        logger,
      );
      return { messageId, streamId };
    case 'run':
      await enqueueRun({ ...job, runId: reply.runId }, logger);
      return { messageId, streamId, runId: reply.runId };
    case 'resume': {
      const { id: runId, messageId: triggerId, questionMessageId } = reply.run;
      if (questionMessageId) await removeClarifyingQuestionTimeout(questionMessageId, logger);
      const resume = { answerMessageId: messageId };
      await enqueueRun({ ...job, messageId: triggerId, runId, resume }, logger);
      return { messageId, streamId, runId };
    }
  }
};

export const chatService = {
  /** Persists a user Message (or reopens the one a regeneration answers), records who may read the reply stream and enqueues the job; the worker does the LLM work (ADR-0013, ADR-0014). */
  async sendMessage(
    sessionId: string,
    input: SendMessageDTO,
    user: ChatUser,
    logger: RequestLogger,
  ): Promise<SentMessage> {
    const userId = user.id;
    assertWithinTokenLimit(input.content);
    const { messageId, reply, providers, mock } = await persistMessage(
      sessionId,
      userId,
      input,
      isMetered(user),
    );
    await userService.touchLastActive(userId);

    // The assistant Message is persisted under the stream's id, so one id names both.
    const streamId = randomUUID();
    // A Guest holds no Own key and a mock reply uses none. Looked up again here, from the facts the allowance hook used.
    const { keyRefs } =
      user.isAnonymous || mock ? { keyRefs: undefined } : await selectOwnKeys(userId, providers);
    const refs = keyRefs && { keyRefs };
    await streamService.register(streamId, sessionId, userId);

    const sent = await enqueueReply(
      reply,
      { userId, sessionId, messageId, streamId, ...refs },
      input.regenerateMessageId !== undefined,
      logger,
    );
    // The User's other tabs refetch the Session, which now names the stream to join.
    liveService.publish(userId, { type: 'reply.changed', sessionId }, logger);
    return sent;
  },
};
