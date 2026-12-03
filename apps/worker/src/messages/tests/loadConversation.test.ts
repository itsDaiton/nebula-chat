import { describe, expect, it } from 'vitest';
import { NotFoundError } from '@nebula-chat/errors';
import { loadConversation, MAX_HISTORY_MESSAGES } from '@worker/messages/loadConversation';
import type { MessageStore, StoredMessage } from '@worker/messages/messageStore';

const message = (id: string, role: StoredMessage['role'] = 'user'): StoredMessage => ({
  id,
  role,
  content: `content ${id}`,
});

// The store returns newest first, as Postgres does.
const storeOf = (newestFirst: StoredMessage[]) => {
  const limits: number[] = [];
  const store: Pick<MessageStore, 'findRecentMessages'> = {
    findRecentMessages: async (_sessionId, limit) => {
      limits.push(limit);
      return newestFirst;
    },
  };
  return { store, limits };
};

describe('loadConversation', () => {
  it('splits the triggering Message from the history before it, oldest first', async () => {
    const { store } = storeOf([message('trigger'), message('a2', 'assistant'), message('u1')]);

    const conversation = await loadConversation(store, 's1', 'trigger');

    expect(conversation.userMessage.id).toBe('trigger');
    expect(conversation.history).toEqual([
      { role: 'user', content: 'content u1' },
      { role: 'assistant', content: 'content a2' },
    ]);
  });

  it('keeps the loaded Messages for a caller that needs another one among them', async () => {
    const { store } = storeOf([message('trigger'), message('answer')]);

    const conversation = await loadConversation(store, 's1', 'trigger');

    expect(conversation.recent.map((m) => m.id)).toEqual(['trigger', 'answer']);
  });

  it('loads at most the most recent MAX_HISTORY_MESSAGES', async () => {
    const { store, limits } = storeOf([message('trigger')]);

    await loadConversation(store, 's1', 'trigger');

    expect(limits).toEqual([MAX_HISTORY_MESSAGES]);
  });

  it('fails NotFound when the triggering Message is not among them', async () => {
    const { store } = storeOf([message('other')]);

    await expect(loadConversation(store, 's1', 'trigger')).rejects.toBeInstanceOf(NotFoundError);
  });
});
