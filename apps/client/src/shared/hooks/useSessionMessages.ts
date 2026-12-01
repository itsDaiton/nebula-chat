import { useListMessages } from '@/libs/api/generated/messages/messages';
import type { Message } from '@/libs/api/generated/model/message';

/** A Session's Messages, oldest first; `select` reshapes them, and nothing is fetched while no Session is open. */
export const useSessionMessages = <T = Message[]>(
  sessionId: string | undefined,
  select?: (messages: Message[]) => T,
) => useListMessages({ sessionId }, { query: { enabled: Boolean(sessionId), select } });
