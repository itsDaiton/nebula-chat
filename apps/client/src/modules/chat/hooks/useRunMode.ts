import { CreateSessionBodyReplyMode } from '@/libs/api/generated/model/createSessionBodyReplyMode';
import { useAuth } from '@/modules/auth/hooks/useAuth';
import { useChatStreamStore } from '@/modules/chat/stores/useChatStreamStore';
import { useMessageStore } from '@/modules/chat/stores/useMessageStore';
import { useWaitingRunState } from '@/modules/chat/hooks/useWaitingRunState';
import { useSessionDetail } from '@/shared/hooks/useSessionDetail';

/** The Session's Reply mode once it has one; on a new chat, the toggle. A Guest's is always Direct. */
export const useRunMode = () => {
  const { isRegistered } = useAuth();
  const { isRunMode: isToggledOn, toggleRunMode } = useMessageStore();
  const sessionId = useChatStreamStore((chat) => chat.sessionId);
  const { data: session } = useSessionDetail(sessionId);
  // A waiting Run takes the next message as its answer, so there is no mode to pick.
  const isAnswering = useWaitingRunState().waitingRun !== null;
  // Between the first send and the Session read, the toggle that chose the mode still holds it.
  const isRun = session ? session.replyMode === 'run' : isToggledOn;
  const isLocked = Boolean(sessionId);

  return {
    canRun: isRegistered && !isLocked && !isAnswering,
    isRegistered,
    isAnswering,
    isRunMode: isRegistered && isRun,
    // What a send or a regenerate asks for.
    replyMode:
      isRegistered && isRun ? CreateSessionBodyReplyMode.run : CreateSessionBodyReplyMode.direct,
    toggleRunMode,
  };
};
