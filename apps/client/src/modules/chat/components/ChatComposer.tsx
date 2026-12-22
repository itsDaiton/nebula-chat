import { ArchivedSessionBar } from '@/modules/chat/components/ArchivedSessionBar';
import { ChatInputBar } from '@/modules/chat/components/ChatInputBar';
import type { ChatComposerProps } from '@/modules/chat/types/types';

/** The composer, or on an archived Session the bar that restores it. */
export const ChatComposer = ({ archivedSessionId, onSend, isLoading }: ChatComposerProps) =>
  archivedSessionId ? (
    <ArchivedSessionBar sessionId={archivedSessionId} />
  ) : (
    <ChatInputBar onSend={onSend} isLoading={isLoading} />
  );
