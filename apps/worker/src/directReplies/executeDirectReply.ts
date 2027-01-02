import { findModel, resolveParameters } from '@nebula-chat/contracts';
import type {
  DirectReplyJob,
  Model,
  ModelParameters,
  ModelProvider,
  ReplyUsage,
  ResolvedParameters,
} from '@nebula-chat/contracts';
import {
  BadRequestError,
  InvalidParameterError,
  ModelRetiredError,
  NotFoundError,
} from '@nebula-chat/errors';
import { componentLogger } from '@nebula-chat/otel';
import { replyCacheKey } from '@nebula-chat/redis';
import { readCachedReply } from '@worker/directReplies/replyCache';
import type { ReplyCache } from '@worker/directReplies/replyCache';
import type { DirectReplyStore } from '@worker/directReplies/directReplyStore';
import type { StreamChat } from '@worker/directReplies/streamChat';
import { callModel } from '@worker/llm/callModel';
import type { Prompts } from '@worker/llm/prompts';
import { loadConversation } from '@worker/messages/loadConversation';
import { replySource } from '@worker/mock/mockReply';
import type { MockReplies } from '@worker/mock/mockReply';
import type { ModelCallLedger } from '@worker/modelCalls/modelCallLedger';
import { recordCachedModelCall, recordModelCall } from '@worker/modelCalls/recordModelCall';
import type { KeyResolverFactory } from '@worker/ownKeys/keyResolver';
import { executeReply } from '@worker/replies/executeReply';
import { EMPTY_REPLY_MESSAGE } from '@worker/replies/replyCopy';
import type { ReplyEndDeps } from '@worker/replies/replyStream';

export type DirectReplyDeps = ReplyEndDeps & {
  store: DirectReplyStore;
  cache: ReplyCache;
  ledger: ModelCallLedger;
  /** The model call: `directReplies/streamChat` in production. */
  streamChat: StreamChat;
  prompts: Prompts;
  keys: KeyResolverFactory;
  mock: MockReplies;
  /** How often the model call checks for a cancel request. Default 1 s. */
  cancelPollMs?: number;
};

// The server resolved these for the Session's Model, so a refusal means the Model was Retired or changed since.
const directReplyParameters = (
  model: Model,
  requested: ModelParameters = {},
): ResolvedParameters => {
  const resolution = resolveParameters(model, requested, { metered: false });
  if (resolution.ok) return resolution.parameters;
  if ('parameter' in resolution.refusal) {
    throw new InvalidParameterError(
      `The Session's Model changed and does not take this Message's ${resolution.refusal.parameter}. Send it again.`,
    );
  }
  throw new ModelRetiredError(model.id);
};

/** Streams one Direct reply, from the cache or its Model, and persists it under the stream's id. */
export const executeDirectReply = async (
  job: DirectReplyJob,
  deps: DirectReplyDeps,
): Promise<void> => {
  const { store, cache, ledger, logger } = deps;
  const { streamId, sessionId, userId } = job;
  const jobKeys = deps.keys({ userId, keyRefs: job.keyRefs });
  const startMs = Date.now();
  const tokens: string[] = [];
  let model: string | undefined;
  let provider: ModelProvider | undefined;
  let usage: ReplyUsage | undefined;

  const save = (extra: { tokenCount: number | null; cached?: true }): Promise<void> =>
    store.createAssistantMessage({ id: streamId, sessionId, content: tokens.join(''), ...extra });

  await executeReply(
    {
      ...deps,
      reply: job,
      keys: jobKeys,
      label: 'Direct reply',
      event: 'chat.reply.completed',
      attributes: () => ({
        'gen_ai.provider.name': provider,
        'gen_ai.request.model': model,
        'gen_ai.usage.input_tokens': usage?.promptTokens,
        'gen_ai.usage.output_tokens': usage?.completionTokens,
      }),
      detail: () => [model, `${usage?.totalTokens ?? 0} tokens`].join(' · '),
      // Usage only arrives once a model call completes, so a stopped reply has no token count.
      keepPartial: async () => {
        if (tokens.join('').trim()) await save({ tokenCount: null });
      },
    },
    async ({ events, signal, checkCancelled, cancellable, complete }) => {
      const session = await store.findSession(sessionId, userId);
      if (!session) throw new NotFoundError('Session', sessionId);
      model = session.model;
      const { mock, keys, baseUrl, cacheKeyModel } = replySource(deps.mock, session, jobKeys);
      const { userMessage, history } = await loadConversation(store, sessionId, job.messageId);
      const catalogModel = findModel(session.model);
      if (!catalogModel) throw new BadRequestError(`Unsupported model: ${session.model}`);
      // Before the cache, as a Retired model takes no replies, replayed ones included.
      const parameters = directReplyParameters(catalogModel, job.parameters);
      provider = catalogModel.provider;
      const target = { provider, model: session.model };
      const subject = {
        ...target,
        parameters,
        idempotencyKey: streamId,
        userId,
        sessionId,
        ownKey: keys.isOwn(target.provider),
        mock,
      };
      // A reply stopped while its job waited in the queue never reaches the model.
      await checkCancelled();

      const onToken = (token: string): void => {
        tokens.push(token);
        events.push({ type: 'token', token });
      };
      const onUsage = (reported: ReplyUsage): void => {
        usage = reported;
        events.push({ type: 'usage', ...reported });
      };

      const cacheKey = replyCacheKey(
        sessionId,
        cacheKeyModel(session.model),
        parameters,
        userMessage.content,
      );
      // Regenerate skips the lookup; its capture below then overwrites the entry (ADR-0009).
      const hit = job.regenerate ? null : await readCachedReply(cache, cacheKey);
      if (hit) {
        hit.tokens.forEach(onToken);
        if (hit.usage) onUsage(hit.usage);
        await events.flushed();
        await save({ tokenCount: hit.usage?.totalTokens ?? null, cached: true });
        const link = { messageId: streamId, contextMessages: history.length };
        await recordCachedModelCall(ledger, logger, subject, startMs, link);
        await complete('completed', 'replayed from the cache', { 'nebula.cache.key': cacheKey });
        return;
      }

      // A replay makes no model call, so only a live reply needs the provider's key.
      const apiKey = await keys.keyFor(target.provider);
      const config = {
        ...target,
        parameters,
        apiKey,
        baseUrl: await baseUrl(),
        systemPrompt: deps.prompts.directReply,
        history,
        userMessage: userMessage.content,
        logger: componentLogger(logger, 'llm'),
        signal,
      };
      const reply = await recordModelCall(
        ledger,
        logger,
        subject,
        (onCallUsage) =>
          cancellable(() =>
            keys.guard(target.provider, () =>
              callModel(target, () => deps.streamChat(config, { onToken, onCallUsage })),
            ),
          ),
        {
          signal,
          save: async (streamed) => {
            onUsage(streamed.usage);
            await events.flushed();
            if (!tokens.join('').trim()) throw new Error(EMPTY_REPLY_MESSAGE);
            await save({ tokenCount: streamed.usage.totalTokens });
            return { messageId: streamId, contextMessages: streamed.contextMessages };
          },
        },
      );
      if (reply.cutOff) return complete('completed', 'completed, cut off at a token limit');
      await complete('completed', 'completed');
      // Never a cut-off reply: a repeat would replay the same broken-off text.
      await cache.set(cacheKey, { tokens, usage: reply.usage });
    },
  );
};
