import { useAuth } from '@/modules/auth/hooks/useAuth';
import { useWaitingRun } from '@/modules/chat/hooks/useWaitingRun';
import { useChatStreamStore } from '@/modules/chat/stores/useChatStreamStore';
import { useRunModeStore } from '@/modules/chat/stores/useRunModeStore';
import type { RunModeBlock } from '@/modules/chat/types/types';
import { useSessionDetail } from '@/shared/hooks/useSessionDetail';

/** The Session's Reply mode once it has one; on a new chat, the toggle. A Guest's is always Direct. */
export const useRunMode = () => {
  const { isRegistered } = useAuth();
  const { isRunMode, toggleRunMode } = useRunModeStore();
  const sessionId = useChatStreamStore((chat) => chat.sessionId);
  const { data: session } = useSessionDetail(sessionId);
  const isAnswering = useWaitingRun() !== null;
  // Between the first send and the Session read, the toggle that chose the mode still holds it.
  const pickedMode = isRunMode ? 'run' : 'direct';

  let block: RunModeBlock | null = null;
  if (!isRegistered) block = 'guest';
  else if (isAnswering) block = 'answering';
  else if (sessionId) block = 'locked';

  return {
    replyMode: isRegistered ? (session?.replyMode ?? pickedMode) : 'direct',
    block,
    toggleRunMode,
  };
};
