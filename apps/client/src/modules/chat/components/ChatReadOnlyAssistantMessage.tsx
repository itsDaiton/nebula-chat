import { MessageMetaRow } from '@/modules/chat/components/MessageMetaRow';
import type { ChatMessageProps } from '@/modules/chat/types/types';
import { MarkdownContent } from '@/modules/chat/components/markdown-content';

/** An answer as an Admin reads it: the text and its meta row, with nothing tied to the live chat. */
export const ChatReadOnlyAssistantMessage = ({ message }: Pick<ChatMessageProps, 'message'>) => {
  // A Run that ended without an answer; its card belongs to the live chat, and the Admin reads it on the Runs page.
  if (!message.content) return null;
  return (
    <div className="group/message mb-[26px]">
      <MarkdownContent content={message.content} />
      <MessageMetaRow message={message} />
    </div>
  );
};
