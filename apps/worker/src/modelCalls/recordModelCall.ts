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
  reasoningTokens: 0,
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
      reasoningTokens: usage.reasoningTokens,
      tokensEstimated: usage.estimated,
      costUsd: subject.mock ? 0 : estimateCost(subject.model, usage),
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

/** Runs `call` and records it once, a failure included. `save` stores the Message the row links; if it throws, the row goes in unlinked. */
export const recordModelCall = async <T>(
  ledger: ModelCallLedger,
  logger: Logger,
  subject: ModelCallSubject,
  call: (reportUsage: (usage: CallUsage) => void) => Promise<T>,
  { signal, save }: { signal?: AbortSignal; save?: (result: T) => Promise<ModelCallLink> } = {},
): Promise<T> => {
  const startMs = Date.now();
  let usage = NO_USAGE;
  let outcome: ModelCallOutcome = 'failed';
  let link: ModelCallLink | undefined;
  try {
    const result = await call((reported) => {
      usage = reported;
    });
    outcome = 'completed';
    link = await save?.(result);
    return result;
  } finally {
    if (outcome === 'failed' && signal?.aborted) outcome = 'cancelled';
    const durationMs = Date.now() - startMs;
    await append(ledger, logger, subject, { usage, durationMs, outcome, cached: false, link });
  }
};

/** Records a replayed Cache entry: it called no provider, so it costs nothing. */
export const recordCachedModelCall = (
  ledger: ModelCallLedger,
  logger: Logger,
  subject: ModelCallSubject,
  startMs: number,
  link: ModelCallLink,
): Promise<void> =>
  // A replay made no call, so it ran on no key and sent no Parameters.
  append(
    ledger,
    logger,
    { ...subject, ownKey: false, parameters: {} },
    {
      usage: NO_USAGE,
      durationMs: Date.now() - startMs,
      outcome: 'completed',
      cached: true,
      link,
    },
  );
