import { beforeEach, describe, expect, it } from 'vitest';
import { useChatStreamStore } from '@/modules/chat/stores/useChatStreamStore';
import { IDLE_REPLY } from '@/modules/chat/streaming/replyState';

const store = () => useChatStreamStore.getState();

beforeEach(() => {
  useChatStreamStore.setState({
    history: [],
    reply: IDLE_REPLY,
    sessionId: undefined,
  });
});

describe('useChatStreamStore', () => {
  it('accepts an updater, so a token can append without a stale read', () => {
    store().setHistory([{ id: 'm1', role: 'assistant', content: 'He' }]);

    store().setHistory((previous) => previous.map((m) => ({ ...m, content: `${m.content}llo` })));

    expect(store().history[0]?.content).toBe('Hello');
  });
});

describe('useChatStreamStore transitions', () => {
  const thread = [{ id: 'm1', role: 'user' as const, content: 'hi' }];

  it('begins a send with a fresh reply, no stream and no remembered refusal', () => {
    useChatStreamStore.setState({ streamId: 'old', allowanceReached: 'message' });

    store().beginSend(thread);

    expect(store()).toMatchObject({
      history: thread,
      streamId: null,
      reply: { status: 'sending', stopRequested: false },
      allowanceReached: null,
    });
  });

  it('remembers a stop pressed before the stream is named, then follows the stream', () => {
    store().beginSend(thread);
    store().requestStop();
    expect(store().reply).toEqual({ status: 'sending', stopRequested: true });

    store().markStreaming('st1');
    expect(store()).toMatchObject({ streamId: 'st1', reply: { status: 'streaming' } });
  });

  it('re-attaches to a reply in flight in an open Session', () => {
    store().beginResume('s1', 'st1', thread);

    expect(store()).toMatchObject({
      sessionId: 's1',
      streamId: 'st1',
      history: thread,
      reply: { status: 'streaming' },
    });
  });

  it('rests a navigating reply at the end it reached, and leaves any other alone', () => {
    store().setReply({ status: 'navigating', end: { status: 'stopped' } });
    store().restReply();
    expect(store().reply).toEqual({ status: 'stopped' });

    store().setReply({ status: 'streaming' });
    store().restReply();
    expect(store().reply).toEqual({ status: 'streaming' });
  });

  it.each([{ status: 'streaming' as const }, { status: 'failed' as const, error: 'x' }])(
    'opens a Session without the $status reply of the one before it',
    (reply) => {
      store().markStreaming('st1');
      store().setReply(reply);

      store().openSession('s1', thread);

      expect(store()).toMatchObject({
        sessionId: 's1',
        history: thread,
        reply: IDLE_REPLY,
        streamId: null,
      });
    },
  );

  it('draws the newest Messages of a long Session first, and never drops one it has drawn', () => {
    const long = Array.from({ length: 45 }, (_, index) => ({ ...thread[0]!, id: `m${index}` }));
    const drawn = () => store().history.slice(store().firstDrawn);

    store().openSession('s1', long);
    expect(drawn()).toEqual(long.slice(15));

    store().setHistory((previous) => [...previous, { ...thread[0]!, id: 'sent' }]);
    expect(drawn()).toHaveLength(31);

    store().drawOlder(10);
    expect(drawn()).toHaveLength(41);
    store().drawOlder(10);
    expect(drawn()).toEqual(store().history);
  });

  it.each(['a short Session', 'a new chat'])('draws all of %s', (next) => {
    store().openSession(
      's1',
      Array.from({ length: 45 }, () => thread[0]!),
    );

    if (next === 'a new chat') store().clearSession();
    else store().openSession('s2', thread);

    expect(store().firstDrawn).toBe(0);
  });

  it('clears the routed Session', () => {
    store().openSession('s1', thread);
    store().clearSession();
    expect(store()).toMatchObject({ history: [], sessionId: undefined, reply: IDLE_REPLY });
  });

  it('marks a cancelled Run ended in the thread, so its card says so before a reload', () => {
    const question = { id: 'm2', role: 'assistant' as const, content: 'Which city?' };
    store().openSession('s1', [
      { ...question, id: 'm0', runId: 'r0', run: { status: 'completed', steps: [] } },
      { ...question, runId: 'r1', run: { status: null, steps: [] } },
    ]);

    store().markRunCancelled('r1');

    expect(store().cancelledRunId).toBe('r1');
    expect(store().history.map(({ run }) => run?.status)).toEqual(['completed', 'cancelled']);
  });
});
