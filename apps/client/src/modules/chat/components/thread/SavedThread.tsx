import { MessageList } from '@/modules/chat/components/thread/MessageList';
import { mapSessionMessages } from '@/modules/chat/utils/session/mapMessages';
import type { SavedThreadProps } from '@/modules/chat/types/types';

/** A Session's saved Messages in the chat's own rendering, read-only. */
export const SavedThread = ({ messages }: SavedThreadProps) => (
  <MessageList history={mapSessionMessages(messages)} isStreaming={false} readOnly />
);
