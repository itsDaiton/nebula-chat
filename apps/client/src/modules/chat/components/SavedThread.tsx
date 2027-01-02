import { ChatMessageList } from '@/modules/chat/components/ChatMessageList';
import { mapSessionMessages } from '@/modules/chat/utils/mapSessionMessages';
import type { SavedThreadProps } from '@/modules/chat/types/types';

/** A Session's saved Messages in the chat's own rendering, read-only. */
export const SavedThread = ({ messages }: SavedThreadProps) => (
  <ChatMessageList history={mapSessionMessages(messages)} isStreaming={false} readOnly />
);
