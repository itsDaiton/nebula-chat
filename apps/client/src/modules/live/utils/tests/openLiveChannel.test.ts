import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubWebSocket } from '@/test/webSocket';
import { openLiveChannel } from '@/modules/live/utils/openLiveChannel';

const EVENT = { type: 'session.changed', sessionId: '11111111-1111-4111-8111-111111111111' };

const onEvent = vi.fn();
const onReopen = vi.fn();
let server: ReturnType<typeof stubWebSocket>;
let close: () => void;

beforeEach(() => {
  vi.useFakeTimers();
  // The longest wait full jitter can pick.
  vi.spyOn(Math, 'random').mockReturnValue(1);
  server = stubWebSocket();
  close = openLiveChannel({ onEvent, onReopen });
});

afterEach(() => {
  close();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  onEvent.mockReset();
  onReopen.mockReset();
});

/** Drops the socket and returns how long the channel waits before it opens the next one. */
const waitAfterDrop = () => {
  const before = server.sockets.length;
  server.latest().drop();
  let waited = 0;
  while (server.sockets.length === before) {
    vi.advanceTimersByTime(100);
    waited += 100;
  }
  return waited;
};

describe('openLiveChannel', () => {
  it('connects to the API over a WebSocket', () => {
    expect(server.sockets.map(({ url }) => url)).toEqual(['ws://localhost:3000/api/live']);
  });

  it('passes on an event, and drops what is not one', () => {
    server.latest().receive(JSON.stringify(EVENT));
    server.latest().receive(JSON.stringify({ ...EVENT, type: 'session.exploded' }));
    server.latest().receive('not json');
    server.latest().receive(new ArrayBuffer(1));

    expect(onEvent.mock.calls).toEqual([[EVENT]]);
  });

  it('asks for a resync on every open but the first', () => {
    server.latest().open();
    expect(onReopen).not.toHaveBeenCalled();

    waitAfterDrop();
    server.latest().open();
    waitAfterDrop();
    server.latest().open();

    expect(onReopen).toHaveBeenCalledTimes(2);
  });

  it('waits at most 0.5 s, doubling to 30 s, and starts over after an open', () => {
    const waits = Array.from({ length: 8 }, waitAfterDrop);
    expect(waits).toEqual([500, 1_000, 2_000, 4_000, 8_000, 16_000, 30_000, 30_000]);

    server.latest().open();
    expect(waitAfterDrop()).toBe(500);
  });

  it('spreads the waits over the whole range', () => {
    vi.mocked(Math.random).mockReturnValue(0.2);

    expect(waitAfterDrop()).toBe(100);
  });

  it('reconnects at once when the server ends a socket at its maximum lifetime', () => {
    server.latest().open();
    server.latest().drop(4000);

    expect(server.sockets).toHaveLength(2);
  });

  it.each([
    ['the browser comes back online', () => window.dispatchEvent(new Event('online'))],
    ['the tab becomes visible', () => document.dispatchEvent(new Event('visibilitychange'))],
  ])('reconnects at once when %s, and only once', (_when, happen) => {
    server.latest().drop();

    happen();
    expect(server.sockets).toHaveLength(2);

    vi.advanceTimersByTime(60_000);
    expect(server.sockets).toHaveLength(2);
  });

  it('stays disconnected while the tab turns hidden', () => {
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    server.latest().drop();

    document.dispatchEvent(new Event('visibilitychange'));

    expect(server.sockets).toHaveLength(1);
  });

  it('never reconnects once its User is revoked', () => {
    server.latest().open();
    server.latest().drop(4401);

    vi.advanceTimersByTime(60_000);
    window.dispatchEvent(new Event('online'));
    document.dispatchEvent(new Event('visibilitychange'));

    expect(server.sockets).toHaveLength(1);
  });

  it('waits to be visible again once evicted, then reconnects once and resyncs', () => {
    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    server.latest().open();
    server.latest().drop(4008);

    vi.advanceTimersByTime(60_000);
    window.dispatchEvent(new Event('online'));
    document.dispatchEvent(new Event('visibilitychange'));
    expect(server.sockets).toHaveLength(1);

    visibility.mockReturnValue('visible');
    document.dispatchEvent(new Event('visibilitychange'));
    server.latest().open();
    document.dispatchEvent(new Event('visibilitychange'));

    expect(server.sockets).toHaveLength(2);
    expect(onReopen).toHaveBeenCalledOnce();
  });

  it('opens no second socket when the tab becomes visible with one open', () => {
    server.latest().open();

    document.dispatchEvent(new Event('visibilitychange'));

    expect(server.sockets).toHaveLength(1);
  });

  it('closes with 1000 and never reconnects', async () => {
    server.latest().open();

    close();
    await vi.advanceTimersByTimeAsync(60_000);
    window.dispatchEvent(new Event('online'));

    expect(server.latest().closedWith).toBe(1000);
    expect(server.sockets).toHaveLength(1);
  });

  it('gives up a pending reconnect when closed', () => {
    server.latest().drop();

    close();
    vi.advanceTimersByTime(60_000);

    expect(server.sockets).toHaveLength(1);
  });
});
