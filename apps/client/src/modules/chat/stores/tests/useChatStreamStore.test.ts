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
  it('accepts a direct history value', () => {
    store().setHistory([{ id: 'm1', role: 'user', content: 'hi' }]);

    expect(store().history).toHaveLength(1);
  });

  it('accepts an updater, so a token can append without a stale read', () => {
    store().setHistory([{ id: 'm1', role: 'assistant', content: 'He' }]);

    store().setHistory((previous) => previous.map((m) => ({ ...m, content: `${m.content}llo` })));

    expect(store().history[0]?.content).toBe('Hello');
  });

  it('records and clears the session id', () => {
    store().setSessionId('c1');
    expect(store().sessionId).toBe('c1');

    store().setSessionId(undefined);
    expect(store().sessionId).toBeUndefined();
  });
});

describe('useChatStreamStore transitions', () => {
  const thread = [{ id: 'm1', role: 'user' as const, content: 'hi' }];

  it('begins a send with a fresh reply, no stream and no remembered refusal', () => {
    useChatStreamStore.setState({ streamId: 'old', isMessageAllowanceReached: true });

    store().beginSend(thread);

    expect(store()).toMatchObject({
      history: thread,
      streamId: null,
      reply: { status: 'sending', stopRequested: false },
      isMessageAllowanceReached: false,
      isSpendAllowanceReached: false,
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

  it('hands a refused send back, with the allowance it hit', () => {
    store().beginSend(thread);

    store().rejectSend([], { isSpendAllowanceReached: true });

    expect(store()).toMatchObject({
      history: [],
      reply: IDLE_REPLY,
      isSpendAllowanceReached: true,
    });
  });

  it('opens a Session keeping a reply in flight, and drops a finished one', () => {
    store().setReply({ status: 'streaming' });
    store().openSession('s1', thread);
    expect(store()).toMatchObject({ sessionId: 's1', reply: { status: 'streaming' } });

    store().setReply({ status: 'failed', error: 'x' });
    store().openSession('s2', thread);
    expect(store().reply).toEqual(IDLE_REPLY);
  });

  it('clears the routed Session, and notes a cancelled Run', () => {
    store().openSession('s1', thread);
    store().clearSession();
    expect(store()).toMatchObject({ history: [], sessionId: undefined, reply: IDLE_REPLY });

    store().markRunCancelled('r1');
    expect(store().cancelledRunId).toBe('r1');
  });
});
