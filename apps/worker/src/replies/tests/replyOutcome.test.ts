import { afterEach, describe, expect, it, vi } from 'vitest';
import { BadRequestError } from '@nebula-chat/errors';
import { captureLogger, eventLines, LEVEL } from '@nebula-chat/otel/testing';
import { memoryStream } from '@worker/jobs/tests/directReplyFakes';
import { cancelReply, durationOf, failReply } from '@worker/replies/replyOutcome';
import type { ReplyEnd } from '@worker/replies/replyOutcome';

const setup = () => {
  const redis = memoryStream();
  const log = captureLogger();
  const end: ReplyEnd = {
    stream: redis.stream,
    logger: log.logger,
    streamId: 's1',
    label: 'Direct reply',
    event: 'chat.reply.completed',
    attributes: () => ({ 'nebula.duration_ms': 5 }),
  };
  return { redis, log, end };
};

afterEach(() => vi.useRealTimers());

describe('durationOf', () => {
  it('gives milliseconds and one-decimal seconds from the same clock read', () => {
    vi.useFakeTimers();
    vi.setSystemTime(2_500);

    expect(durationOf(0)).toEqual({ ms: 2_500, text: '2.5 s' });
  });
});

describe('failReply', () => {
  it('logs once at warn for a caller error, then streams the error and ends', async () => {
    const { redis, log, end } = setup();

    await failReply(end, new BadRequestError('nope'));

    expect(eventLines(log.lines, 'chat.reply.completed')).toMatchObject([
      { level: LEVEL.warn, 'nebula.outcome': 'failed' },
    ]);
    expect(redis.events.get('s1')?.map((e) => e.type)).toEqual(['error', 'end']);
  });

  it('logs at error for anything else, with a generic envelope', async () => {
    const { redis, log, end } = setup();

    await failReply(end, new Error('boom'));

    expect(eventLines(log.lines, 'chat.reply.completed')).toMatchObject([{ level: LEVEL.error }]);
    expect(redis.events.get('s1')?.[0]).toMatchObject({ type: 'error', error: 'Internal' });
  });

  it('runs `settle` between the error and the end', async () => {
    const { redis, end } = setup();
    const seen: string[] = [];

    await failReply(end, new Error('boom'), async () => {
      seen.push(...(redis.events.get('s1') ?? []).map((e) => e.type));
    });

    expect(seen).toEqual(['error']);
  });

  it('still ends the stream when `settle` throws', async () => {
    const { redis, log, end } = setup();

    await failReply(end, new Error('boom'), async () => {
      throw new Error('postgres down');
    });

    expect(redis.events.get('s1')?.map((e) => e.type)).toEqual(['error', 'end']);
    expect(eventLines(log.lines, 'chat.stream.end.failed')).toMatchObject([{ level: LEVEL.warn }]);
  });

  it('warns, and resolves, when the stream cannot be ended', async () => {
    const { redis, log, end } = setup();
    redis.stream.append = async () => {
      throw new Error('redis down');
    };

    await expect(failReply(end, new Error('boom'))).resolves.toBeUndefined();

    expect(eventLines(log.lines, 'chat.stream.end.failed')).toMatchObject([{ level: LEVEL.warn }]);
  });
});

describe('cancelReply', () => {
  it('finishes, ends as cancelled and logs once at info', async () => {
    const { redis, log, end } = setup();
    const finish = vi.fn(async () => undefined);

    await cancelReply(end, { finish });

    expect(finish).toHaveBeenCalledOnce();
    expect(redis.events.get('s1')).toEqual([{ type: 'end', reason: 'cancelled' }]);
    expect(eventLines(log.lines, 'chat.reply.completed')).toMatchObject([
      { level: LEVEL.info, 'nebula.outcome': 'cancelled' },
    ]);
  });

  it('fails the reply, still ending its stream, when it cannot be finished', async () => {
    const { redis, log, end } = setup();

    await cancelReply(end, {
      finish: async () => {
        throw new Error('postgres down');
      },
    });

    expect(redis.events.get('s1')?.map((e) => e.type)).toEqual(['error', 'end']);
    expect(eventLines(log.lines, 'chat.reply.completed')).toMatchObject([
      { level: LEVEL.error, 'nebula.outcome': 'failed' },
    ]);
  });
});
