import { describe, expect, it } from 'vitest';
import { createFlags } from '../flags';
import { createReplyStreams } from '../replyStreams';
import { createStreams } from '../streams';
import type { StreamReadConnection } from '../streams';

/** One in-memory Redis: strings with TTLs, and a stream per key. */
const setup = () => {
  const strings = new Map<string, { value: string; ttlSeconds: number }>();
  const streams = new Map<string, string[]>();
  const connect = async () => undefined;
  const main = {
    get: async (key: string) => strings.get(key)?.value ?? null,
    set: async (key: string, value: string, _mode: 'EX', ttlSeconds: number) => {
      strings.set(key, { value, ttlSeconds });
      return 'OK';
    },
    exists: async (key: string) => (strings.has(key) || streams.has(key) ? 1 : 0),
    xadd: async (key: string, _id: '*', _field: string, value: string) => {
      streams.set(key, [...(streams.get(key) ?? []), value]);
      return `${streams.get(key)?.length}-0`;
    },
    expire: async (key: string) => {
      streams.delete(key);
      return 1;
    },
  };
  const reader: StreamReadConnection = {
    xread: async (_c, _n, _b, _ms, _s, key) => [
      [key, (streams.get(key) ?? []).map((payload, i) => [`${i + 1}-0`, ['payload', payload]])],
    ],
    disconnect: () => undefined,
  };
  const flags = createFlags({ connection: main, connect });
  const replyStreams = createReplyStreams({
    connection: main,
    connect,
    streams: createStreams({ writer: main, connect, readerConnection: () => reader }),
    flags,
  });
  return { replyStreams, strings, streams };
};

describe('replyStreams', () => {
  it('keeps the owner under its own key for a day', async () => {
    const { replyStreams, strings } = setup();

    await replyStreams.saveOwner('s1', 'u1');

    expect(await replyStreams.findOwner('s1')).toBe('u1');
    expect(strings.get('stream-owner:s1')).toEqual({ value: 'u1', ttlSeconds: 86_400 });
    expect(await replyStreams.findOwner('other')).toBeNull();
  });

  it('names a Session’s reply as active until its stream has ended', async () => {
    const { replyStreams, strings } = setup();
    await replyStreams.saveActive('sess', 's1');

    expect(await replyStreams.findActive('sess')).toBe('s1');
    expect(await replyStreams.findLast('sess')).toBe('s1');
    expect(strings.get('session-stream:sess')?.ttlSeconds).toBe(86_400);

    await replyStreams.markEnded('s1');

    expect(await replyStreams.findActive('sess')).toBeNull();
    expect(await replyStreams.findLast('sess')).toBe('s1');
  });

  it('reads a stream as expired only once it ended and its entries are gone', async () => {
    const { replyStreams } = setup();

    expect(await replyStreams.isExpired('s1')).toBe(false);

    await replyStreams.append('s1', '{"type":"end"}');
    await replyStreams.markEnded('s1');
    expect(await replyStreams.isExpired('s1')).toBe(false);

    await replyStreams.expire('s1', 60);
    expect(await replyStreams.isExpired('s1')).toBe(true);
    expect(await replyStreams.isExpired('queued-never-ended')).toBe(false);
  });

  it('raises the cancel flags with the caller’s TTL', async () => {
    const { replyStreams, strings } = setup();

    expect(await replyStreams.isCancelled('s1')).toBe(false);
    await replyStreams.requestCancel('s1', 900);
    await replyStreams.requestRunCancel('r1', 900);

    expect(await replyStreams.isCancelled('s1')).toBe(true);
    expect(await replyStreams.isRunCancelled('r1')).toBe(true);
    expect(strings.get('stream-cancel:s1')?.ttlSeconds).toBe(900);
    expect(strings.get('run-cancel:r1')?.ttlSeconds).toBe(900);
  });

  it('tails the stream a worker appended to', async () => {
    const { replyStreams } = setup();
    await replyStreams.append('s1', 'one');
    await replyStreams.append('s1', 'two');

    const reader = replyStreams.open('s1');

    expect((await reader.read('0', 10)).map((e) => e.payload)).toEqual(['one', 'two']);
    reader.close();
  });
});
