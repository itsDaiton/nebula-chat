import { describe, expect, it, vi } from 'vitest';
import { BadRequestError, InvalidOwnKeyError } from '@nebula-chat/errors';
import { captureLogger, eventLines, LEVEL } from '@nebula-chat/otel/testing';
import { liveChannel } from '@nebula-chat/redis';
import { memoryStream } from '@worker/jobs/tests/replyFakes';
import { memoryPublisher } from '@worker/live/tests/liveFakes';
import { operatorKeyResolver } from '@worker/llm/tests/keyFakes';
import { executeReply, findAppError } from '@worker/replies/executeReply';
import type { ReplyContext, ReplySpec } from '@worker/replies/executeReply';

const USER_ID = '11111111-1111-4111-8111-111111111111';
const SESSION_ID = '22222222-2222-4222-8222-222222222222';

const setup = (overrides: Partial<ReplySpec> = {}) => {
  const operations: string[] = [];
  const redis = memoryStream(operations);
  const live = memoryPublisher(operations);
  const log = captureLogger();
  const spec: ReplySpec = {
    stream: redis.stream,
    logger: log.logger,
    pubsub: live.pubsub,
    reply: { streamId: 's1', sessionId: SESSION_ID, userId: USER_ID },
    keys: operatorKeyResolver({})({ userId: 'u' }),
    cancelPollMs: 1,
    label: 'Run',
    event: 'chat.run.completed',
    attributes: () => ({ 'nebula.run.id': 'r1' }),
    detail: () => '5 tokens',
    keepPartial: async () => undefined,
    ...overrides,
  };
  const execute = (produce: (context: ReplyContext) => Promise<void>) =>
    executeReply(spec, produce);
  const types = () => redis.events.get('s1')?.map((e) => e.type) ?? [];
  const summaries = () => eventLines(log.lines, 'chat.run.completed');
  return { redis, live, operations, log, execute, types, summaries };
};

const throws = (error: Error) => async () => {
  throw error;
};

/** Work that only ends when its signal aborts. */
const untilAborted = ({ signal, cancellable }: ReplyContext, timeoutMs?: number) =>
  cancellable(
    () =>
      new Promise<void>((_, reject) =>
        signal.addEventListener('abort', () => reject(new Error('aborted'))),
      ),
    timeoutMs,
  );

describe('executeReply', () => {
  it('ends a completed reply once and writes one info line with its duration', async () => {
    const { execute, types, summaries } = setup();

    await execute(({ complete }) => complete('partial', 'partial'));

    expect(types()).toEqual(['end']);
    expect(summaries()).toMatchObject([
      { level: LEVEL.info, 'nebula.outcome': 'partial', 'nebula.run.id': 'r1' },
    ]);
    expect(summaries()[0]?.['nebula.duration_ms']).toEqual(expect.any(Number));
    expect(summaries()[0]?.msg).toMatch(/^Run partial · 5 tokens · \d+\.\d s$/);
  });

  describe('when it fails', () => {
    it('logs once at warn for a caller error, then streams the error and ends', async () => {
      const { execute, types, summaries } = setup();

      await execute(throws(new BadRequestError('nope')));

      expect(summaries()).toMatchObject([{ level: LEVEL.warn, 'nebula.outcome': 'failed' }]);
      expect(types()).toEqual(['error', 'end']);
    });

    it('logs at error for anything else, with a generic envelope', async () => {
      const { redis, execute, summaries } = setup();

      await execute(throws(new Error('boom')));

      expect(summaries()).toMatchObject([{ level: LEVEL.error }]);
      expect(redis.events.get('s1')?.[0]).toMatchObject({ type: 'error', error: 'Internal' });
    });

    it('records the failure between the error and the end', async () => {
      const seen: string[] = [];
      const { execute, types } = setup({ recordFailure: async () => void seen.push(...types()) });

      await execute(throws(new Error('boom')));

      expect(seen).toEqual(['error']);
    });

    it('still ends the stream, and warns, when the failure cannot be recorded', async () => {
      const { log, execute, types } = setup({ recordFailure: throws(new Error('postgres down')) });

      await execute(throws(new Error('boom')));

      expect(types()).toEqual(['error', 'end']);
      expect(eventLines(log.lines, 'chat.stream.end.failed')).toMatchObject([
        { level: LEVEL.warn },
      ]);
    });

    it('warns, and resolves, when the stream cannot be ended', async () => {
      const { redis, log, execute } = setup();
      redis.stream.append = throws(new Error('redis down'));

      await expect(execute(throws(new Error('boom')))).resolves.toBeUndefined();

      expect(eventLines(log.lines, 'chat.stream.end.failed')).toMatchObject([
        { level: LEVEL.warn },
      ]);
    });
  });

  describe('with tries left', () => {
    it('rethrows and leaves the stream open', async () => {
      const { log, execute, types, summaries } = setup({ canRetry: true });

      await expect(execute(throws(new Error('boom')))).rejects.toThrow('boom');

      expect(types()).toEqual([]);
      expect(summaries()).toEqual([]);
      expect(eventLines(log.lines, 'chat.run.retrying')).toMatchObject([{ level: LEVEL.warn }]);
    });

    it('fails at once for a caller error or a timeout, which would only repeat', async () => {
      const caller = setup({ canRetry: true });
      await caller.execute(throws(new BadRequestError('nope')));
      expect(caller.types()).toEqual(['error', 'end']);

      const slow = setup({ canRetry: true });
      await slow.execute((context) => untilAborted(context, 5));
      expect(slow.types()).toEqual(['error', 'end']);
    });
  });

  describe('when its User stops it', () => {
    it('keeps what was produced, ends as cancelled and logs once at info', async () => {
      const keepPartial = vi.fn(async () => undefined);
      const { redis, execute, summaries } = setup({ keepPartial });
      redis.cancelled.add('s1');

      await execute((context) => untilAborted(context));

      expect(keepPartial).toHaveBeenCalledOnce();
      expect(redis.events.get('s1')).toEqual([{ type: 'end', reason: 'cancelled' }]);
      expect(summaries()).toMatchObject([{ level: LEVEL.info, 'nebula.outcome': 'cancelled' }]);
    });

    it('keeps polling after a failed check', async () => {
      const { redis, execute } = setup();
      let checks = 0;
      redis.stream.isCancelled = async () => {
        checks += 1;
        if (checks === 1) throw new Error('redis blip');
        return true;
      };

      await execute((context) => untilAborted(context));

      expect(redis.events.get('s1')).toEqual([{ type: 'end', reason: 'cancelled' }]);
    });

    it('fails, never retries, and still ends its stream when what it produced cannot be kept', async () => {
      const { redis, execute, types, summaries } = setup({
        canRetry: true,
        keepPartial: throws(new Error('postgres down')),
      });
      redis.cancelled.add('s1');

      await execute(({ checkCancelled }) => checkCancelled());

      expect(types()).toEqual(['error', 'end']);
      expect(summaries()).toMatchObject([{ level: LEVEL.error, 'nebula.outcome': 'failed' }]);
    });
  });
});

describe('telling the User’s tabs that the reply ended', () => {
  const endings = {
    finished: { produce: ({ complete }: ReplyContext) => complete('completed', 'completed') },
    failed: { produce: throws(new Error('boom')) },
    'was cancelled': {
      cancelled: true,
      produce: ({ checkCancelled }: ReplyContext) => checkCancelled(),
    },
    'failed, with no record of it': {
      produce: throws(new Error('boom')),
      recordFailure: throws(new Error('postgres down')),
    },
  };

  it.each(Object.entries(endings))(
    'publishes reply.changed once, after the stream ended, for a reply that %s',
    async (_name, { produce, ...ending }) => {
      const { redis, live, operations, execute } = setup(
        'recordFailure' in ending ? { recordFailure: ending.recordFailure } : {},
      );
      if ('cancelled' in ending) redis.cancelled.add('s1');

      await execute(produce);

      expect(live.published).toEqual([
        {
          channel: liveChannel(USER_ID),
          event: { type: 'reply.changed', sessionId: SESSION_ID },
        },
      ]);
      expect(operations.at(-1)).toBe('publish:reply.changed');
    },
  );

  it('publishes nothing for an attempt that will be retried: its stream is still open', async () => {
    const { live, execute } = setup({ canRetry: true });

    await expect(execute(throws(new Error('boom')))).rejects.toThrow('boom');

    expect(live.published).toEqual([]);
  });

  it('leaves the reply completed when the publish fails', async () => {
    const { log, execute, types, summaries } = setup({
      pubsub: { publish: throws(new Error('redis down')) },
    });

    await execute(({ complete }) => complete('completed', 'completed'));

    expect(types()).toEqual(['end']);
    expect(summaries()).toMatchObject([{ 'nebula.outcome': 'completed' }]);
    expect(eventLines(log.lines, 'live.publish.failed')).toMatchObject([{ level: LEVEL.warn }]);
  });
});

describe('findAppError', () => {
  it('finds the error that speaks for itself under a wrapper or an aggregate', () => {
    const own = new InvalidOwnKeyError('openai');

    expect(findAppError(new Error('wrapped', { cause: own }))).toBe(own);
    expect(findAppError(new AggregateError([new Error('x'), own]))).toBe(own);
  });

  it('is undefined when nothing in the chain is an app error', () => {
    expect(findAppError(new Error('plain', { cause: new Error('inner') }))).toBeUndefined();
  });
});
