import { MemorySaver } from '@langchain/langgraph';
import { beforeEach, describe, expect, it } from 'vitest';
import type { RunJob } from '@nebula-chat/contracts';
import { captureLogger, eventLines } from '@nebula-chat/otel/testing';
import { liveChannel } from '@nebula-chat/redis';
import { createClarifyingQuestionTimeoutProcessor } from '@worker/jobs/clarifyingQuestionTimeout';
import { memoryPublisher } from '@worker/live/tests/liveFakes';
import type { WaitingRun, WaitingRunStore } from '@worker/runs/waitingRunStore';

const RUN_ID = '55555555-5555-4555-8555-555555555555';
const QUESTION_ID = '66666666-6666-4666-8666-666666666666';
const EARLIER_QUESTION_ID = '77777777-7777-4777-8777-777777777777';
const IDS: WaitingRun = {
  userId: '11111111-1111-4111-8111-111111111111',
  sessionId: '22222222-2222-4222-8222-222222222222',
  messageId: '33333333-3333-4333-8333-333333333333',
};

let status: string;
let currentQuestionId: string;
let live: ReturnType<typeof memoryPublisher>;
let log: ReturnType<typeof captureLogger>;
let cancelled: boolean;
let enqueued: RunJob[];
let checkpointer: MemorySaver;
let deleted: string[];

const store: WaitingRunStore = {
  settleWaiting: async (_runId, next, questionMessageId) => {
    if (status !== 'waiting') return null;
    if (questionMessageId !== currentQuestionId) return null;
    status = next;
    return IDS;
  },
};

const fire = (data: unknown = { runId: RUN_ID, questionMessageId: QUESTION_ID }) =>
  createClarifyingQuestionTimeoutProcessor({
    runs: store,
    checkpointer,
    isCancelled: async () => cancelled,
    enqueueRun: async (job) => {
      enqueued.push(job);
    },
    pubsub: live.pubsub,
    logger: log.logger,
  })({ id: 'job-1', data });

beforeEach(() => {
  status = 'waiting';
  currentQuestionId = QUESTION_ID;
  live = memoryPublisher();
  log = captureLogger();
  cancelled = false;
  enqueued = [];
  deleted = [];
  checkpointer = new MemorySaver();
  checkpointer.deleteThread = async (id) => {
    deleted.push(id);
  };
});

describe('the Clarifying question timeout job', () => {
  it('queues the Run and enqueues its resume without an answer', async () => {
    await fire();

    expect(status).toBe('queued');
    expect(enqueued).toEqual([
      { ...IDS, runId: RUN_ID, streamId: expect.any(String), resume: { answerMessageId: null } },
    ]);
  });

  it('ends a cancelled waiting Run `cancelled` and deletes its checkpoints', async () => {
    cancelled = true;

    await fire();

    expect(status).toBe('cancelled');
    expect(deleted).toEqual([RUN_ID]);
    expect(enqueued).toEqual([]);
  });

  it('tells the owner’s tabs that a waiting Run was cancelled', async () => {
    cancelled = true;

    await fire();

    expect(live.published).toEqual([
      {
        channel: liveChannel(IDS.userId),
        event: { type: 'reply.changed', sessionId: IDS.sessionId },
      },
    ]);
  });

  it('does nothing when an answer settled the Run first', async () => {
    status = 'queued';

    await fire();

    expect(status).toBe('queued');
    expect(enqueued).toEqual([]);
    expect(deleted).toEqual([]);
  });

  it('settles once when fired twice', async () => {
    await fire();
    await fire();

    expect(enqueued).toHaveLength(1);
  });

  it('settles the wait on the question the Run is waiting on', async () => {
    await fire({ runId: RUN_ID, questionMessageId: QUESTION_ID });

    expect(status).toBe('queued');
    expect(enqueued).toHaveLength(1);
  });

  it('settles nothing for a question the Run no longer waits on', async () => {
    await fire({ runId: RUN_ID, questionMessageId: EARLIER_QUESTION_ID });

    expect(status).toBe('waiting');
    expect(enqueued).toEqual([]);
    expect(deleted).toEqual([]);
    expect(eventLines(log.lines, 'chat.run.wait.settled')).toEqual([
      expect.objectContaining({ msg: 'Wait already settled' }),
    ]);
  });

  it('cancels nothing for a question the Run no longer waits on', async () => {
    cancelled = true;

    await fire({ runId: RUN_ID, questionMessageId: EARLIER_QUESTION_ID });

    expect(status).toBe('waiting');
    expect(deleted).toEqual([]);
  });

  it('drops a payload without a question Message ID', async () => {
    await fire({ runId: RUN_ID });

    expect(status).toBe('waiting');
    expect(enqueued).toEqual([]);
  });

  it('drops a payload that breaks the contract', async () => {
    await fire({ runId: 'nope', questionMessageId: QUESTION_ID });

    expect(status).toBe('waiting');
    expect(enqueued).toEqual([]);
  });
});
