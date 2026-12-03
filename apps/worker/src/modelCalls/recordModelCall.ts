import { estimateCost } from '@nebula-chat/contracts';
import type { ModelCallOutcome } from '@nebula-chat/db';
import { componentLogger, logEvent } from '@nebula-chat/otel';
import type { Logger } from '@nebula-chat/otel';
import type { CallUsage } from '@worker/llm/callUsage';
import type {
  ModelCallLedger,
  ModelCallLink,
  ModelCallSubject,
} from '@worker/modelCalls/modelCallLedger';

const NO_USAGE: CallUsage = {
  inputTokens: 0,
  cachedInputTokens: 0,
  outputTokens: 0,
  estimated: false,
};

// The one writer of the ledger. The cost is priced now and stored, so a later price change leaves history alone.
// A failed write is logged, never thrown: the reply is already made and a lost row must not unmake it.
const append = async (
  ledger: ModelCallLedger,
  logger: Logger,
  subject: ModelCallSubject,
  call: {
    usage: CallUsage;
    durationMs: number;
    outcome: ModelCallOutcome;
    cached: boolean;
    link?: ModelCallLink | undefined;
  },
): Promise<void> => {
  const { usage, link, ...rest } = call;
  try {
    await ledger.append({
      ...subject,
      ...link,
      inputTokens: usage.inputTokens,
      cachedInputTokens: usage.cachedInputTokens,
      outputTokens: usage.outputTokens,
      tokensEstimated: usage.estimated,
      costUsd: estimateCost(subject.model, usage),
      ...rest,
    });
  } catch (err) {
    logEvent(
      componentLogger(logger, 'chat'),
      'warn',
      'model_call.record.failed',
      { err, 'gen_ai.request.model': subject.model, 'nebula.outcome': call.outcome },
      'Model call could not be recorded; continuing without it',
    );
  }
};

/**
 * Runs `call`; a failure is recorded (`cancelled` when `signal` aborted, else `failed`) and rethrown.
 * A success is recorded only when the caller calls `record`, so a Message can be saved first and linked.
 */
export const runModelCall = async <T>(
  ledger: ModelCallLedger,
  logger: Logger,
  subject: ModelCallSubject,
  call: (reportUsage: (usage: CallUsage) => void) => Promise<T>,
  signal?: AbortSignal,
): Promise<{ result: T; record: (link?: ModelCallLink) => Promise<void> }> => {
  const startMs = Date.now();
  let usage = NO_USAGE;
  const record = (outcome: ModelCallOutcome, link?: ModelCallLink): Promise<void> =>
    append(ledger, logger, subject, {
      usage,
      durationMs: Date.now() - startMs,
      outcome,
      cached: false,
      link,
    });
  let result: T;
  try {
    result = await call((reported) => {
      usage = reported;
    });
  } catch (error) {
    await record(signal?.aborted ? 'cancelled' : 'failed');
    throw error;
  }
  return { result, record: (link) => record('completed', link) };
};

/** Runs `call` and records it once, unlinked: a Step's call. */
export const recordModelCall = async <T>(
  ledger: ModelCallLedger,
  logger: Logger,
  subject: ModelCallSubject,
  call: (reportUsage: (usage: CallUsage) => void) => Promise<T>,
  signal?: AbortSignal,
): Promise<T> => {
  const { result, record } = await runModelCall(ledger, logger, subject, call, signal);
  await record();
  return result;
};

/** Records a replayed Cache entry: it called no provider, so it costs nothing. */
export const recordCachedModelCall = (
  ledger: ModelCallLedger,
  logger: Logger,
  subject: ModelCallSubject,
  startMs: number,
  link: ModelCallLink,
): Promise<void> =>
  // A replay made no call, so it ran on no key.
  append(
    ledger,
    logger,
    { ...subject, ownKey: false },
    {
      usage: NO_USAGE,
      durationMs: Date.now() - startMs,
      outcome: 'completed',
      cached: true,
      link,
    },
  );
