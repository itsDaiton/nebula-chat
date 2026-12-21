import { describe, expect, it } from 'vitest';
import { settleRun } from '@worker/runs/settleRun';

const job = { runId: 'run-1', sessionId: 'session-1', streamId: 'stream-1' };

const harness = () => {
  const calls: string[] = [];
  const events: unknown[] = [];
  const deps = {
    runs: {
      createAssistantMessage: async (m: unknown) => void calls.push(`message:${JSON.stringify(m)}`),
      finishRun: async (_id: string, f: unknown) => void calls.push(`finish:${JSON.stringify(f)}`),
    },
    checkpointer: { deleteThread: async () => void calls.push('deleteThread') },
    stream: {
      append: async (_id: string, e: unknown) => {
        calls.push('append');
        events.push(e);
      },
    },
  };
  return { calls, events, deps: deps as never };
};

describe('settleRun', () => {
  it('saves the answer, finishes the Run, drops its checkpoints, then tells the stream', async () => {
    const { calls, events, deps } = harness();

    await settleRun(deps, job, { status: 'completed', tokensUsed: 5, answer: 'hi' });

    expect(calls).toEqual([
      'message:{"id":"stream-1","sessionId":"session-1","runId":"run-1","content":"hi","tokenCount":5}',
      'finish:{"status":"completed","tokensUsed":5}',
      'deleteThread',
      'append',
    ]);
    expect(events).toEqual([{ type: 'run-finished', runId: 'run-1', status: 'completed' }]);
  });

  it('saves no Message for a failure, and carries it on the event', async () => {
    const { calls, events, deps } = harness();
    const error = { error: 'Internal', message: 'x' } as never;

    await settleRun(deps, job, { status: 'failed', tokensUsed: 3, error });

    expect(calls[0]).toBe('finish:{"status":"failed","tokensUsed":3}');
    expect(events).toEqual([{ type: 'run-finished', runId: 'run-1', status: 'failed', error }]);
  });

  it('saves no Message for a Run stopped before it answered', async () => {
    const { calls, deps } = harness();

    await settleRun(deps, job, { status: 'cancelled', tokensUsed: 3, answer: ' ' });

    expect(calls[0]).toBe('finish:{"status":"cancelled","tokensUsed":3}');
  });
});
