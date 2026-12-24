import { useRouterState } from '@tanstack/react-router';
import { useChatStreamStore } from '@/modules/chat/stores/useChatStreamStore';

/** Whether the chat on screen has no Session yet: the first message makes one, though the route only follows once its reply ends. */
export const useIsNewChat = () => {
  const isIndex = useRouterState({ select: (state) => state.location.pathname === '/' });
  const hasSession = useChatStreamStore((chat) => chat.sessionId !== undefined);
  return isIndex && !hasSession;
};
