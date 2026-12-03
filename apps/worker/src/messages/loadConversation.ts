import { NotFoundError } from '@nebula-chat/errors';
import type { HistoryMessage } from '@worker/llm/history';
import type { MessageStore, StoredMessage } from '@worker/messages/messageStore';

/** The most recent Messages loaded into a reply's context. */
export const MAX_HISTORY_MESSAGES = 20;

/** The Message that triggered a reply, the Session's earlier Messages oldest first, and every Message loaded. */
export const loadConversation = async (
  store: Pick<MessageStore, 'findRecentMessages'>,
  sessionId: string,
  messageId: string,
): Promise<{ userMessage: StoredMessage; history: HistoryMessage[]; recent: StoredMessage[] }> => {
  const recent = await store.findRecentMessages(sessionId, MAX_HISTORY_MESSAGES);
  const userMessage = recent.find((m) => m.id === messageId);
  if (!userMessage) throw new NotFoundError('Message', messageId);
  const history = recent
    .filter((m) => m.id !== messageId)
    .toReversed()
    .map(({ role, content }) => ({ role, content }));
  return { userMessage, history, recent };
};
