import { afterAll, describe, expect, it } from 'vitest';
import { withSpan } from '@nebula-chat/otel';
import { captureSpans } from '@nebula-chat/otel/testing';
import type { RunJob } from '@nebula-chat/contracts';
import { enqueueRun } from '@worker/jobs/enqueueRun';

const spans = captureSpans();
afterAll(() => spans.stop());

const job: RunJob = {
  userId: '11111111-1111-4111-8111-111111111111',
  sessionId: '22222222-2222-4222-8222-222222222222',
  messageId: '33333333-3333-4333-8333-333333333333',
  streamId: '44444444-4444-4444-8444-444444444444',
  runId: '55555555-5555-4555-8555-555555555555',
  resume: { answerMessageId: null },
};

const fakeQueue = () => {
  const added: { name: string; data: RunJob; options: unknown }[] = [];
  return {
    added,
    add: async (name: string, data: RunJob, options: unknown) => {
      added.push({ name, data, options });
    },
  };
};

describe('enqueueRun', () => {
  it('adds a run job with the contracts retry options', async () => {
    const queue = fakeQueue();
    await enqueueRun(queue, job, { attempts: 4, backoffMs: 2_000 });
    expect(queue.added).toEqual([
      {
        name: 'run',
        data: job,
        options: { attempts: 4, backoff: { type: 'exponential', delay: 2_000 } },
      },
    ]);
  });

  it('carries the active trace so a resumed Run continues it', async () => {
    const queue = fakeQueue();
    await withSpan('consumer', {}, () => enqueueRun(queue, job, { attempts: 1, backoffMs: 1 }));
    expect(queue.added[0]!.data.traceparent).toMatch(/^00-[0-9a-f]{32}-[0-9a-f]{16}-0[01]$/);
  });

  it('rejects a job that breaks the contract', async () => {
    const queue = fakeQueue();
    await expect(
      enqueueRun(queue, { ...job, runId: 'nope' }, { attempts: 1, backoffMs: 1 }),
    ).rejects.toThrow();
    expect(queue.added).toEqual([]);
  });
});
