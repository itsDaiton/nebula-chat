import { describe, expect, it } from 'vitest';
import { mapSessionMessages } from '@/modules/chat/utils/mapSessionMessages';

const aMessage = (id: string, role: string, content: string) => ({
  id,
  role,
  content,
  sessionId: 'c1',
  tokenCount: 3,
  cached: false,
  model: null,
  estimatedCostUsd: null,
  runId: null,
  contextTokens: null,
  contextMessages: null,
  unansweredRunId: null,
  createdAt: '2026-01-01T00:00:00.000Z',
});

describe('mapSessionMessages', () => {
  it('keeps only the fields the chat view renders', () => {
    expect(mapSessionMessages([aMessage('m1', 'user', 'hello')])).toEqual([
      {
        id: 'm1',
        role: 'user',
        content: 'hello',
        tokenCount: 3,
        model: null,
        estimatedCostUsd: null,
        runId: null,
        contextTokens: null,
        contextMessages: null,
      },
    ]);
  });

  it('carries the Model, cost and Run once the API returns them', () => {
    const [mapped] = mapSessionMessages([
      {
        ...aMessage('m1', 'assistant', 'hi'),
        model: 'gpt-4.1',
        estimatedCostUsd: 0.002,
        runId: 'run-1',
        contextTokens: 120,
        contextMessages: 4,
      },
    ]);

    expect(mapped).toMatchObject({
      model: 'gpt-4.1',
      estimatedCostUsd: 0.002,
      runId: 'run-1',
      contextTokens: 120,
      contextMessages: 4,
    });
  });

  it('preserves order', () => {
    const mapped = mapSessionMessages([
      aMessage('a', 'user', 'first'),
      aMessage('b', 'assistant', 'second'),
    ]);

    expect(mapped.map((m) => m.id)).toEqual(['a', 'b']);
  });

  it('follows a prompt with the Run that ended without answering it', () => {
    const mapped = mapSessionMessages([
      { ...aMessage('a', 'user', 'first'), unansweredRunId: 'run-1' },
      aMessage('b', 'user', 'second'),
    ]);

    expect(mapped.map(({ id, role, content, runId }) => ({ id, role, content, runId }))).toEqual([
      { id: 'a', role: 'user', content: 'first', runId: null },
      { id: 'run-1', role: 'assistant', content: '', runId: 'run-1' },
      { id: 'b', role: 'user', content: 'second', runId: null },
    ]);
  });

  it('drops a message whose role the chat view cannot render', () => {
    const mapped = mapSessionMessages([
      aMessage('a', 'user', 'kept'),
      aMessage('b', 'tool', 'dropped'),
    ]);

    expect(mapped.map((m) => m.id)).toEqual(['a']);
  });

  it('maps an empty session to an empty list', () => {
    expect(mapSessionMessages([])).toEqual([]);
  });
});
