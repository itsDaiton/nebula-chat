import { describe, expect, it } from 'vitest';
import { captureLogger } from '@nebula-chat/otel/testing';
import type { ModelCall, ModelCallSubject } from '@worker/modelCalls/modelCallLedger';
import { recordModelCall } from '@worker/modelCalls/recordModelCall';

const subject: ModelCallSubject = {
  idempotencyKey: 'key-1',
  userId: 'u',
  sessionId: 's',
  provider: 'openai',
  parameters: { maxOutput: 16_384 },
  model: 'gpt-4o-mini',
};

const setup = () => {
  const rows: ModelCall[] = [];
  const ledger = { append: async (call: ModelCall) => void rows.push(call) };
  return { rows, ledger, logger: captureLogger().logger };
};

describe('recordModelCall', () => {
  it('writes the row only once the Message is saved, linked to it', async () => {
    const { rows, ledger, logger } = setup();
    let rowsWhenSaving: number | undefined;

    const result = await recordModelCall(
      ledger,
      logger,
      subject,
      async (report) => {
        report({
          inputTokens: 10,
          cachedInputTokens: 0,
          outputTokens: 5,
          reasoningTokens: 0,
          estimated: false,
        });
        return 'answer';
      },
      {
        save: async () => {
          rowsWhenSaving = rows.length;
          return { messageId: 'm', contextMessages: 3 };
        },
      },
    );

    expect(result).toBe('answer');
    expect(rowsWhenSaving).toBe(0);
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

  it('records a completed call unlinked when its Message cannot be saved, then rethrows', async () => {
    const { rows, ledger, logger } = setup();

    await expect(
      recordModelCall(ledger, logger, subject, async () => 1, {
        save: () => Promise.reject(new Error('postgres down')),
      }),
    ).rejects.toThrow('postgres down');

    expect(rows).toMatchObject([{ outcome: 'completed' }]);
    expect(rows[0]?.messageId).toBeUndefined();
  });

  it('records a failed call, and a stopped one as cancelled, then rethrows', async () => {
    const failed = setup();
    await expect(
      recordModelCall(failed.ledger, failed.logger, subject, () => Promise.reject(new Error('x'))),
    ).rejects.toThrow('x');
    expect(failed.rows.map((r) => r.outcome)).toEqual(['failed']);

    const stopped = setup();
    const call = () => Promise.reject(new Error('aborted'));
    await expect(
      recordModelCall(stopped.ledger, stopped.logger, subject, call, {
        signal: AbortSignal.abort(),
      }),
    ).rejects.toThrow();
    expect(stopped.rows.map((r) => r.outcome)).toEqual(['cancelled']);
  });

  it('records a completed call unlinked', async () => {
    const { rows, ledger, logger } = setup();

    await recordModelCall(ledger, logger, subject, async () => 1);

    expect(rows).toMatchObject([{ outcome: 'completed', cached: false }]);
    expect(rows[0]?.messageId).toBeUndefined();
  });
});
