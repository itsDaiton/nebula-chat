import { describe, expect, it } from 'vitest';
import type { ChatMessage } from '@/modules/chat/types/types';
import {
  failReply,
  savedPromptId,
  startRun,
  withEmptyReply,
  withPrompt,
  withSavedPrompt,
  withReply,
} from '@/modules/chat/streaming/reply/history';

const user: ChatMessage = { id: 'u1', role: 'user', content: 'what is 2+2?' };
const reply: ChatMessage = { id: 'a1', role: 'assistant', content: '2+' };

describe('withReply', () => {
  it('updates only the trailing assistant Message', () => {
    expect(withReply([user, reply], (last) => ({ ...last, content: '4' }))).toEqual([
      user,
      { ...reply, content: '4' },
    ]);
  });

  it('returns the same history without a trailing reply', () => {
    const history = [user];

    expect(withReply(history, (last) => ({ ...last, content: 'x' }))).toBe(history);
  });
});

describe('withEmptyReply', () => {
  it('adds an empty assistant Message to fill as the reply streams', () => {
    const [, added] = withEmptyReply([user]);

    expect(added).toMatchObject({ role: 'assistant', content: '' });
    expect(added?.id).toEqual(expect.any(String));
  });
});

describe('withPrompt', () => {
  it('adds a new prompt after the thread', () => {
    expect(withPrompt([user, reply], 'and 3+3?')).toMatchObject([
      user,
      reply,
      { role: 'user', content: 'and 3+3?' },
    ]);
  });

  it('ends a regenerated thread at its last prompt', () => {
    expect(withPrompt([user, reply, user, reply], user.content, true)).toEqual([user, reply, user]);
    expect(withPrompt([user], user.content, true)).toEqual([user]);
  });
});

describe('withSavedPrompt', () => {
  it("puts the server's id on the last prompt, keeping the one that keys its row", () => {
    expect(withSavedPrompt([user, reply, user, reply], 'saved')).toEqual([
      user,
      reply,
      { ...user, savedId: 'saved' },
      reply,
    ]);
  });
});

describe('savedPromptId', () => {
  it("names the prompt by the server's id, or by its own when it came from there or never arrived", () => {
    expect(savedPromptId([user, { ...user, savedId: 'saved' }])).toBe('saved');
    expect(savedPromptId([user])).toBe('u1');
    expect(savedPromptId([])).toBeUndefined();
  });
});

describe('startRun', () => {
  it('gives the reply its Run with no Steps yet', () => {
    expect(startRun([user, reply], 'r1')).toEqual([
      user,
      { ...reply, runId: 'r1', run: { steps: [], status: null } },
    ]);
  });
});

describe('failReply', () => {
  it('replaces the reply text with the error', () => {
    expect(failReply([user, reply], 'Provider down')).toEqual([
      user,
      { ...reply, content: 'Provider down' },
    ]);
  });

  it("marks a Run's reply failed", () => {
    const running = { ...reply, run: { steps: [], status: null } };

    expect(failReply([user, running], 'boom').at(-1)?.run?.status).toBe('failed');
  });

  it('leaves a chat without a trailing reply alone', () => {
    expect(failReply([user], 'boom')).toEqual([user]);
  });
});
