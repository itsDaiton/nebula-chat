import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReplyStreamEvent } from '@nebula-chat/contracts';
import { memoryStream } from '@worker/jobs/tests/replyFakes';
import { createEventQueue } from '@worker/replies/replyStream';

const token = (text: string): ReplyStreamEvent => ({ type: 'token', token: text });
const stepFinished: ReplyStreamEvent = {
  type: 'step-finished',
  stepId: 'step-1',
  status: 'completed',
};

/** Longer than tokens ever gather. */
const LONG_MS = 1_000;

/** A queue over an in-memory stream whose appends each take `appendMs`. */
const setup = ({ appendMs = 0 } = {}) => {
  const redis = memoryStream();
  const { append } = redis.stream;
  redis.stream.append = async (streamId, event) => {
    if (appendMs) await new Promise((resolve) => setTimeout(resolve, appendMs));
    await append(streamId, event);
  };
  const queue = createEventQueue(redis.stream, 's1');
  const pushAll = (...events: ReplyStreamEvent[]) => events.forEach(queue.push);
  return { redis, queue, pushAll, streamed: () => redis.events.get('s1') ?? [] };
};

/** Lets everything that waits on no timer happen. */
const now = () => vi.advanceTimersByTimeAsync(0);

describe('createEventQueue', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('sends the first token at once', async () => {
    const { queue, streamed } = setup();

    queue.push(token('Hi'));
    await now();

    expect(streamed()).toEqual([token('Hi')]);
  });

  it('sends the tokens that arrive close together as one event, in order and in full', async () => {
    const { queue, streamed } = setup();
    queue.push(token('a'));
    await now();

    for (const text of ['b', 'č', '👩‍🚀'.slice(0, 1), '👩‍🚀'.slice(1)]) {
      queue.push(token(text));
      await vi.advanceTimersByTimeAsync(1);
    }
    await vi.advanceTimersByTimeAsync(LONG_MS);

    expect(streamed()).toEqual([token('a'), token('bč👩‍🚀')]);
  });

  it('sends the tokens that arrive during a slow append as one event', async () => {
    const { queue, streamed } = setup({ appendMs: LONG_MS });
    queue.push(token('a'));
    await now();

    for (const text of ['b', 'c', 'd']) {
      queue.push(token(text));
      await vi.advanceTimersByTimeAsync(100);
    }
    await vi.advanceTimersByTimeAsync(2 * LONG_MS);

    expect(streamed()).toEqual([token('a'), token('bcd')]);
  });

  it('never holds back a token that follows a pause', async () => {
    const { queue, streamed } = setup();
    queue.push(token('a'));
    await vi.advanceTimersByTimeAsync(LONG_MS);

    queue.push(token('b'));
    await now();

    expect(streamed()).toEqual([token('a'), token('b')]);
  });

  it('sends any other event at once, after the tokens before it and ahead of those after', async () => {
    const { queue, pushAll, streamed } = setup();
    queue.push(token('a'));
    await now();

    pushAll(token('b'), token('c'), stepFinished, token('d'), stepFinished);
    await now();

    expect(streamed()).toEqual([token('a'), token('bc'), stepFinished, token('d'), stepFinished]);
  });

  it.each(['flushed', 'settled'] as const)('has no wait left once %s is asked for', async (end) => {
    const { queue, streamed } = setup();
    queue.push(token('a'));
    await now();
    queue.push(token('b'));

    const ended = queue[end]();
    await now();

    await expect(ended).resolves.toBeUndefined();
    expect(streamed()).toEqual([token('a'), token('b')]);
  });

  it('reports the first failed append once flushed, and appends nothing after it', async () => {
    const { redis, queue, pushAll, streamed } = setup();
    const append = redis.stream.append;
    redis.stream.append = async (streamId, event) => {
      if (event.type === 'token') throw new Error('redis down');
      await append(streamId, event);
    };

    pushAll(token('a'), stepFinished, token('b'));

    await expect(queue.flushed()).rejects.toThrow('redis down');
    await expect(queue.settled()).resolves.toBeUndefined();
    expect(streamed()).toEqual([]);
  });

  it('keeps a failed append to itself until flushed: unheard, it would exit the worker', async () => {
    const unheard = vi.fn();
    process.on('unhandledRejection', unheard);
    const { redis, queue } = setup();
    redis.stream.append = () => Promise.reject(new Error('redis down'));

    queue.push(token('a'));
    await vi.advanceTimersByTimeAsync(LONG_MS);
    queue.push(stepFinished);
    await vi.advanceTimersByTimeAsync(LONG_MS);
    process.off('unhandledRejection', unheard);

    expect(unheard).not.toHaveBeenCalled();
    await expect(queue.flushed()).rejects.toThrow('redis down');
  });
});
