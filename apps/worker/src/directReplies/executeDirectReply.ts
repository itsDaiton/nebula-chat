import { findModel } from '@nebula-chat/contracts';
import type { DirectReplyJob, ModelProvider, ReplyUsage } from '@nebula-chat/contracts';
import { BadRequestError, ModelRetiredError, NotFoundError } from '@nebula-chat/errors';
import { componentLogger, logEvent } from '@nebula-chat/otel';
import type { LogAttributes, Logger } from '@nebula-chat/otel';
import { replyCacheKey } from '@nebula-chat/redis';
import { readCachedReply } from '@worker/directReplies/replyCache';
import type { ReplyCache } from '@worker/directReplies/replyCache';
import { callModel } from '@worker/llm/callModel';
import type { ChatStreamCallbacks, ChatStreamConfig } from '@worker/directReplies/streamChat';
import type { KeyResolverFactory } from '@worker/ownKeys/keyResolver';
import { scrubError } from '@worker/modelCalls/scrubError';
import type { Prompts } from '@worker/llm/prompts';
import type { ModelCallLedger, ModelCallSubject } from '@worker/modelCalls/modelCallLedger';
import { recordCachedModelCall, executeModelCall } from '@worker/modelCalls/recordModelCall';
import { loadConversation } from '@worker/messages/loadConversation';
import type { DirectReplyStore } from '@worker/directReplies/directReplyStore';
import { EMPTY_REPLY_MESSAGE } from '@worker/replies/replyCopy';
import { cancelReply, durationOf, failReply } from '@worker/replies/replyOutcome';
import type { ReplyEnd } from '@worker/replies/replyOutcome';
import { endStream, watchForCancel, createEventQueue } from '@worker/replies/replyStream';
import type { ReplyStreamWriter } from '@worker/replies/replyStream';

export type StreamChat = (
  config: ChatStreamConfig,
  callbacks: ChatStreamCallbacks,
) => Promise<void>;

export type DirectReplyDeps = {
  store: DirectReplyStore;
  stream: ReplyStreamWriter;
  cache: ReplyCache;
  /** Where each model call, and each replay, is recorded. */
  ledger: ModelCallLedger;
  /** The model call: `directReplies/streamChat` in production. */
  streamChat: StreamChat;
  /** The system prompts, loaded once at boot. */
  prompts: Prompts;
  keys: KeyResolverFactory;
  logger: Logger;
  /** How often the model call checks for a cancel request. Default 250 ms. */
  cancelPollMs?: number;
};

/**
 * Streams one Direct reply, persists it under the stream's id, then ends the stream (after an
 * `error` on failure). A reply its User stops ends as `cancelled`, keeping what it had produced.
 */
export const executeDirectReply = async (
  job: DirectReplyJob,
  deps: DirectReplyDeps,
): Promise<void> => {
  const { store, stream, logger } = deps;
  const keys = deps.keys({ userId: job.userId, keyRefs: job.keyRefs });
  const startMs = Date.now();
  let model: string | undefined;
  let provider: ModelProvider | undefined;
  let usage: ReplyUsage | undefined;
  let contextMessages = 0;
  let cutOff = false;
  // What the model has produced so far: the whole reply, or what a cancelled one keeps.
  let reply = '';
  const tokens: string[] = [];
  const cancel = new AbortController();
  let stopWatching = (): void => undefined;
  // A stop that lands after the model returned is too late: the reply finishes, or fails, as is.
  let modelReturned = false;

  const summary = (): LogAttributes => ({
    'gen_ai.provider.name': provider,
    'gen_ai.request.model': model,
    'gen_ai.usage.input_tokens': usage?.promptTokens,
    'gen_ai.usage.output_tokens': usage?.completionTokens,
    'nebula.duration_ms': durationOf(startMs).ms,
  });

  const replyEnd: ReplyEnd = {
    stream,
    logger,
    streamId: job.streamId,
    label: 'Direct reply',
    event: 'chat.reply.completed',
    attributes: summary,
  };
  // Keeps what a stopped reply had produced; usage only arrives once a model call completes, so it has no token count.
  const keepPartialReply = async (): Promise<void> => {
    if (!reply.trim()) return;
    await store.createAssistantMessage({
      id: job.streamId,
      sessionId: job.sessionId,
      content: reply,
      tokenCount: null,
    });
  };

  // Tokens arrive through a synchronous callback; chaining the appends keeps them in order.
  const events = createEventQueue(stream, job.streamId);

  try {
    const session = await store.findSession(job.sessionId, job.userId);
    if (!session) throw new NotFoundError('Session', job.sessionId);
    model = session.model;

    const { userMessage, history } = await loadConversation(store, job.sessionId, job.messageId);

    const catalogModel = findModel(model);
    if (!catalogModel) throw new BadRequestError(`Unsupported model: ${model}`);
    // A job queued before its Model was Retired; the cache is skipped too, as a Retired model takes no replies.
    if (catalogModel.retired) throw new ModelRetiredError(model);
    provider = catalogModel.provider;
    const subject: ModelCallSubject = {
      idempotencyKey: job.streamId,
      userId: job.userId,
      sessionId: job.sessionId,
      provider,
      model,
      ownKey: keys.isOwn(provider),
    };
    // A reply stopped while its job waited in the queue never reaches the model.
    if (await stream.isCancelled(job.streamId)) {
      cancel.abort();
      await cancelReply(replyEnd, { finish: keepPartialReply });
      return;
    }

    const cacheKey = replyCacheKey(job.sessionId, model, userMessage.content);
    // Regenerate skips the lookup; its capture below then overwrites the entry (ADR-0009).
    const hit = job.regenerate ? null : await readCachedReply(deps.cache, cacheKey);
    if (hit) {
      for (const token of hit.tokens) events.push({ type: 'token', token });
      if (hit.usage) events.push({ type: 'usage', ...hit.usage });
      await events.flushed();
      await store.createAssistantMessage({
        id: job.streamId,
        sessionId: job.sessionId,
        content: hit.tokens.join(''),
        tokenCount: hit.usage?.totalTokens ?? null,
        cached: true,
      });
      await recordCachedModelCall(deps.ledger, logger, subject, startMs, {
        messageId: job.streamId,
        contextMessages: history.length,
      });
      await endStream(job.streamId, { type: 'end' }, stream);
      usage = hit.usage;
      logEvent(
        componentLogger(logger, 'chat'),
        'info',
        'chat.reply.completed',
        { ...summary(), 'nebula.outcome': 'completed', 'nebula.cache.key': cacheKey },
        `Direct reply replayed from the cache · ${model} · ${hit.usage?.totalTokens ?? 0} tokens`,
      );
      return;
    }

    // A replay makes no model call, so only a live reply needs the provider's key.
    const apiKey = await keys.keyFor(provider);

    stopWatching = watchForCancel(job.streamId, deps, cancel);
    const { record } = await executeModelCall(
      deps.ledger,
      logger,
      subject,
      (onCallUsage) =>
        keys.guard(catalogModel.provider, () =>
          callModel({ provider: catalogModel.provider, model: session.model }, () =>
            deps.streamChat(
              {
                provider: catalogModel.provider,
                apiKey,
                model: session.model,
                systemPrompt: deps.prompts.directReply,
                history,
                userMessage: userMessage.content,
                logger: componentLogger(logger, 'llm'),
                signal: cancel.signal,
              },
              {
                onToken: (token) => {
                  reply += token;
                  tokens.push(token);
                  events.push({ type: 'token', token });
                },
                onUsage: (u) => {
                  usage = u;
                  events.push({ type: 'usage', ...u });
                },
                onCallUsage,
                onCutOff: () => {
                  cutOff = true;
                },
                onContext: (count) => {
                  contextMessages = count;
                },
              },
            ),
          ),
        ),
      cancel.signal,
    );
    modelReturned = true;
    stopWatching();
    // The Message is saved before the ledger row that links it; a failure still records the call, unlinked.
    try {
      await events.flushed();
      if (!reply.trim()) throw new Error(EMPTY_REPLY_MESSAGE);
      await store.createAssistantMessage({
        id: job.streamId,
        sessionId: job.sessionId,
        content: reply,
        tokenCount: usage?.totalTokens ?? null,
      });
    } catch (error) {
      await record();
      throw error;
    }
    await record({ messageId: job.streamId, contextMessages });
    await endStream(job.streamId, { type: 'end' }, stream);
    // Replaying a cut-off reply would keep answering a repeat with the same broken-off text.
    if (!cutOff) await deps.cache.set(cacheKey, { tokens, ...(usage && { usage }) });

    logEvent(
      componentLogger(logger, 'chat'),
      'info',
      'chat.reply.completed',
      { ...summary(), 'nebula.outcome': 'completed' },
      `Direct reply completed${cutOff ? ', cut off at a token limit' : ''} · ${model} · ${usage?.totalTokens ?? 0} tokens · ${durationOf(startMs).text}`,
    );
  } catch (error) {
    stopWatching();
    // Provider text can echo a key; clean it before it is logged.
    scrubError(error, keys);
    // Tokens still queued go out first, or `end` would overtake them and the relay would drop them.
    await events.settled();
    if (cancel.signal.aborted && !modelReturned) {
      await cancelReply(replyEnd, { finish: keepPartialReply });
      return;
    }
    await failReply(replyEnd, error);
  }
};
