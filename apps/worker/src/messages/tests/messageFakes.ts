import type { MessageStore, StoredMessage } from '@worker/messages/messageStore';

type StoredAssistantMessage = Parameters<MessageStore['createAssistantMessage']>[0];

/** A Session's Messages in memory, oldest first. */
export const memoryMessages = () => {
  const messages: (StoredMessage & { sessionId: string })[] = [];
  const created: StoredAssistantMessage[] = [];
  const store: MessageStore = {
    findRecentMessages: async (sessionId, limit) =>
      messages
        .filter((m) => m.sessionId === sessionId)
        .toReversed()
        .slice(0, limit)
        .map(({ id, role, content }) => ({ id, role, content })),
    createAssistantMessage: async (message) => {
      created.push(message);
    },
  };
  return { store, messages, created };
};
