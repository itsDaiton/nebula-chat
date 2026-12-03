import { describe, expect, it } from 'vitest';
import { captureLogger } from '@nebula-chat/otel/testing';
import type { ModelCall, ModelCallSubject } from '@worker/modelCalls/modelCallLedger';
import { recordModelCall, runModelCall } from '@worker/modelCalls/recordModelCall';

const subject: ModelCallSubject = {
  idempotencyKey: 'key-1',
  userId: 'u',
  sessionId: 's',
  provider: 'openai',
  model: 'gpt-4o-mini',
};

const setup = () => {
  const rows: ModelCall[] = [];
  const ledger = { append: async (call: ModelCall) => void rows.push(call) };
  return { rows, ledger, logger: captureLogger().logger };
};

describe('runModelCall', () => {
  it('writes nothing until the caller records, then links the row to its Message', async () => {
    const { rows, ledger, logger } = setup();

    const { result, record } = await runModelCall(ledger, logger, subject, async (report) => {
      report({ inputTokens: 10, cachedInputTokens: 0, outputTokens: 5, estimated: false });
      return 'answer';
    });

    expect(result).toBe('answer');
    expect(rows).toEqual([]);
    await record({ messageId: 'm', contextMessages: 3 });
    expect(rows).toMatchObject([
      {
        outcome: 'completed',
        messageId: 'm',
        contextMessages: 3,
        inputTokens: 10,
        outputTokens: 5,
      },
    ]);
  });

  it('records a failed call itself, and a stopped one as cancelled, then rethrows', async () => {
    const failed = setup();
    await expect(
      runModelCall(failed.ledger, failed.logger, subject, () => Promise.reject(new Error('x'))),
    ).rejects.toThrow('x');
    expect(failed.rows.map((r) => r.outcome)).toEqual(['failed']);

    const stopped = setup();
    const controller = new AbortController();
    controller.abort();
    await expect(
      runModelCall(
        stopped.ledger,
        stopped.logger,
        subject,
        () => Promise.reject(new Error('aborted')),
        controller.signal,
      ),
    ).rejects.toThrow();
    expect(stopped.rows.map((r) => r.outcome)).toEqual(['cancelled']);
  });
});

describe('recordModelCall', () => {
  it('records a completed call unlinked', async () => {
    const { rows, ledger, logger } = setup();

    await recordModelCall(ledger, logger, subject, async () => 1);

    expect(rows).toMatchObject([{ outcome: 'completed', cached: false }]);
    expect(rows[0]?.messageId).toBeUndefined();
  });
});
