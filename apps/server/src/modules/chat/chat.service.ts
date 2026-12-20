import { randomUUID } from 'node:crypto';
import { getModel } from '@nebula-chat/contracts';
import {
  ConflictError,
  ModelNotAllowedError,
  ModelRetiredError,
  PayloadTooLargeError,
} from '@nebula-chat/errors';
import type { DbTransaction } from '@nebula-chat/db';
import { db } from '@server/db';
import { isMetered } from '@server/modules/chat/chat.messageAllowance.service';
import type { ChatUser, SendMessageDTO, SentMessage } from '@server/modules/chat/chat.types';
import { messageService } from '@server/modules/message/message.service';
import { replyProvidersOf, selectOwnKeys } from '@server/modules/ownKey/ownKey.selection';
import { runService } from '@server/modules/run/run.service';
import { streamService } from '@server/modules/stream/stream.service';
import { sessionService } from '@server/modules/session/session.service';
import { userService } from '@server/modules/user/user.service';
import { removeClarifyingQuestionTimeout } from '@server/queue/clarifyingQuestionTimeout';
import { enqueueDirectReply } from '@server/queue/directReply';
import { enqueueRun } from '@server/queue/run';
import { countTokens } from '@server/utils/countTokens';
import { orNotFound } from '@server/utils/orNotFound';
import type { RequestLogger } from '@server/utils/requestLogger';

const MAX_PROMPT_TOKENS = 2000;

const assertWithinTokenLimit = (content: string): void => {
  const tokens = countTokens(content);
  if (tokens > MAX_PROMPT_TOKENS) {
    throw new PayloadTooLargeError(
      `User message exceeds token limit. Message has ${tokens} tokens, maximum allowed is ${MAX_PROMPT_TOKENS} tokens.`,
    );
  }
};

// A Retired model stays in the catalog for history only: no Session is bound to it and no reply calls it.
const assertNotRetired = (model: string): void => {
  if (getModel(model).retired) throw new ModelRetiredError(model);
};

// A Premium model is closed to Metered users, who spend the Operator key with no Spend allowance.
const assertAllowed = (model: string, metered: boolean): void => {
  if (metered && getModel(model).premium) throw new ModelNotAllowedError(model);
};

/** What the transaction decided: which Run (if any) the Message belongs to and whether it answers a waiting one. */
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
    // The Model is set per Session (GLOSSARY.md); the picker changes it for this and later replies.
    if (input.model !== undefined && input.model !== session.model) {
      assertNotRetired(input.model);
      // A Run never calls the Session's Model, so only a Direct Session refuses a Premium one here.
      if (session.replyMode === 'direct') assertAllowed(input.model, metered);
      await sessionService.setModelTx(tx, sessionId, input.model);
    }
    // The next Message answers a Run waiting on its question, whatever its mode. Claiming the Run and
    // saving the answer share this transaction, so the timeout job and the answer settle it once.
    const waiting = await runService.claimWaitingTx(tx, sessionId, userId);
    // Only a Direct reply calls the Session's Model; a Run calls its Agents' (the throw rolls back the claim).
    if (!waiting && session.replyMode === 'direct') {
      const model = input.model ?? session.model;
      assertNotRetired(model);
      assertAllowed(model, metered);
    }
    const message = await messageService.createTx(tx, {
      sessionId,
      role: 'user',
      content: input.content,
      ...(waiting && { runId: waiting.id }),
    });
    const providers = replyProvidersOf(session, input.model, waiting !== null);
    if (waiting)
      return { messageId: message.id, runId: waiting.id, answeredRun: waiting, providers };
    const run =
      session.replyMode === 'run'
        ? await runService.createTx(tx, { userId, sessionId, messageId: message.id })
        : undefined;
    return { messageId: message.id, runId: run?.id, answeredRun: undefined, providers };
  });

export const chatService = {
  /** Persists a user Message, records who may read the reply stream and enqueues the job; the worker does the LLM work (ADR-0013, ADR-0014). */
  async sendMessage(
    sessionId: string,
    input: SendMessageDTO,
    user: ChatUser,
    logger: RequestLogger,
  ): Promise<SentMessage> {
    const userId = user.id;
    assertWithinTokenLimit(input.content);
    const { messageId, runId, answeredRun, providers } = await persistMessage(
      sessionId,
      userId,
      input,
      isMetered(user),
    );
    await userService.touchLastActive(userId);

    // The assistant Message is persisted under the stream's id, so one id names both.
    const streamId = randomUUID();
    // A Guest holds no Own key. The reference is looked up again here, from the facts the allowance hook used.
    const { keyRefs } = user.isAnonymous
      ? { keyRefs: undefined }
      : await selectOwnKeys(userId, providers);
    const refs = keyRefs && { keyRefs };
    await streamService.register(streamId, sessionId, userId);

    const job = { userId, sessionId, messageId, streamId, ...refs };
    if (runId === undefined) {
      await enqueueDirectReply(job, logger);
    } else if (answeredRun) {
      if (answeredRun.questionMessageId) {
        await removeClarifyingQuestionTimeout(answeredRun.questionMessageId, logger);
      }
      await enqueueRun(
        { ...job, messageId: answeredRun.messageId, runId, resume: { answerMessageId: messageId } },
        logger,
      );
    } else {
      await enqueueRun({ ...job, runId }, logger);
    }
    return { messageId, streamId, ...(runId !== undefined && { runId }) };
  },
};
