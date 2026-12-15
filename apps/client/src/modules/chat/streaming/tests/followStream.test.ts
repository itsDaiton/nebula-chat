import { HttpResponse, http } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SseFrame } from '@/modules/chat/types/types';
import { followStream } from '@/modules/chat/streaming/followStream';
import { resources } from '@/resources';
import { API_ROUTE } from '@/test/api';
import { sseFrame } from '@/test/chat';
import { server } from '@/test/msw';

// The production backoff allows this many reconnects before the reply fails.
const RECONNECTS = 5;

type Reply = () => Response;

// A reply stream body of `chunks`; `drop` errors it once they are read, as a cut connection does
// (an error before then would discard the chunks still queued, hence the wait for the reader).
const sse =
  (chunks: string[], { drop = false } = {}): Reply =>
  () => {
    const queue = [...chunks];
    const encoder = new TextEncoder();
    return new HttpResponse(
      new ReadableStream({
        async pull(controller) {
          const chunk = queue.shift();
          if (chunk !== undefined) controller.enqueue(encoder.encode(chunk));
          else if (drop) {
            await new Promise((resolve) => setTimeout(resolve, 0));
            controller.error(new Error('connection reset'));
          } else controller.close();
        },
      }),
      { headers: { 'Content-Type': 'text/event-stream' } },
    );
  };

const refusal =
  (status: number, message: string): Reply =>
  () =>
    HttpResponse.json({ success: false, error: 'BadRequest', message }, { status });

const networkFailure: Reply = () => HttpResponse.error();

// Bodies are single-use, so each open builds its reply afresh.
const serve = (...replies: Reply[]) => {
  const opened: { streamId: unknown; lastEventId: string | null }[] = [];
  server.use(
    http.get(API_ROUTE.replyStream, ({ request, params }) => {
      opened.push({
        streamId: params['streamId'],
        lastEventId: new URL(request.url).searchParams.get('lastEventId'),
      });
      return (replies[opened.length - 1] ?? networkFailure)();
    }),
  );
  return opened;
};

const follow = (signal = new AbortController().signal) => {
  const frames: SseFrame[] = [];
  const onExpired = vi.fn(async () => undefined);
  const result = followStream({
    streamId: 'st1',
    signal,
    onEvent: (frame) => {
      frames.push(frame);
      return frame.event === 'end' ? { status: 'idle' } : null;
    },
    onExpired,
  });
  // Settled either way here, so a rejection the test awaits later is never reported as unhandled.
  const settled = result.then(
    () => undefined,
    () => undefined,
  );
  return { result, settled, frames, onExpired };
};

// Fast-forwards every backoff until the follow settles.
const backOffUntil = async (settled: Promise<void>) => {
  let done = false;
  void settled.then(() => (done = true));
  while (!done) await vi.advanceTimersByTimeAsync(10_000);
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('followStream', () => {
  it('applies each event and returns the end the stream reached', async () => {
    const opened = serve(
      sse([sseFrame('token', { token: 'hi' }, '1-0'), sseFrame('end', {}, '1-1')]),
    );
    const { result, frames } = follow();

    await expect(result).resolves.toEqual({ status: 'idle' });
    expect(frames.map(({ event }) => event)).toEqual(['token', 'end']);
    expect(opened).toEqual([{ streamId: 'st1', lastEventId: null }]);
  });

  it('reconnects after a drop from the last event it saw, skipping replayed entries', async () => {
    const opened = serve(
      sse([sseFrame('token', { token: 'a' }, '5-0'), sseFrame('token', { token: 'b' }, '5-1')], {
        drop: true,
      }),
      sse([
        sseFrame('token', { token: 'b' }, '5-1'),
        sseFrame('token', { token: 'c' }, '6-0'),
        sseFrame('end', {}, '6-1'),
      ]),
    );
    const { result, settled, frames } = follow();

    await backOffUntil(settled);

    await expect(result).resolves.toEqual({ status: 'idle' });
    expect(frames.map(({ data }) => data)).toEqual([
      '{"token":"a"}',
      '{"token":"b"}',
      '{"token":"c"}',
      '{}',
    ]);
    expect(opened.at(-1)?.lastEventId).toBe('5-1');
  });

  it('reconnects when the body closes before the end, and when the network fails', async () => {
    const opened = serve(sse([]), networkFailure, sse([sseFrame('end', {}, '1-0')]));
    const { result, settled } = follow();

    await backOffUntil(settled);

    await expect(result).resolves.toEqual({ status: 'idle' });
    expect(opened).toHaveLength(3);
  });

  it('resets the retries once a reconnect delivers an event', async () => {
    serve(
      ...Array.from({ length: RECONNECTS }, () => networkFailure),
      sse([sseFrame('token', { token: 'a' }, '1-0')], { drop: true }),
      sse([sseFrame('end', {}, '1-1')]),
    );
    const { result, settled } = follow();

    await backOffUntil(settled);

    await expect(result).resolves.toEqual({ status: 'idle' });
  });

  it('retries a 5xx refusal', async () => {
    serve(refusal(503, 'Restarting'), sse([sseFrame('end', {}, '1-0')]));
    const { result, settled } = follow();

    await backOffUntil(settled);

    await expect(result).resolves.toEqual({ status: 'idle' });
  });

  it('shows the saved reply instead of an expired stream', async () => {
    serve(() => new HttpResponse(null, { status: 404 }));
    const { result, onExpired, frames } = follow();

    await expect(result).resolves.toEqual({ status: 'idle' });
    expect(onExpired).toHaveBeenCalledOnce();
    expect(frames).toEqual([]);
  });

  it('throws a 4xx refusal at once, with its message', async () => {
    const opened = serve(refusal(403, 'Not your stream'));

    await expect(follow().result).rejects.toThrow('Not your stream');
    expect(opened).toHaveLength(1);
  });

  it('throws the generic message for a refusal without an envelope', async () => {
    serve(() => new HttpResponse(null, { status: 403 }));

    await expect(follow().result).rejects.toThrow(resources.chat.streamError);
  });

  it('gives up once the reconnects run out', async () => {
    const opened = serve();
    const { result, settled } = follow();

    await backOffUntil(settled);

    await expect(result).rejects.toThrow(resources.chat.streamError);
    expect(opened).toHaveLength(RECONNECTS + 1);
  });

  it('throws a 5xx refusal once the reconnects run out', async () => {
    serve(...Array.from({ length: RECONNECTS }, () => networkFailure), refusal(500, 'Still down'));
    const { result, settled } = follow();

    await backOffUntil(settled);

    await expect(result).rejects.toThrow('Still down');
  });

  it('returns null once aborted, without reconnecting', async () => {
    const controller = new AbortController();
    const opened = serve(() => {
      controller.abort();
      return HttpResponse.error();
    });

    await expect(follow(controller.signal).result).resolves.toBeNull();
    expect(opened).toHaveLength(1);
  });

  it('stops waiting out a backoff when aborted', async () => {
    const controller = new AbortController();
    const opened = serve();
    const { result } = follow(controller.signal);

    await vi.waitFor(() => expect(opened).toHaveLength(1));
    controller.abort();

    await expect(result).resolves.toBeNull();
    expect(opened).toHaveLength(1);
  });
});
