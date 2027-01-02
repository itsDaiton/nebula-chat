import { MessageMeta } from '@/modules/chat/components/message/MessageMeta';
import type { ChatMessageProps } from '@/modules/chat/types/types';
import { MarkdownContent } from '@/modules/chat/components/message/MarkdownContent';

/** An answer as an Admin reads it: the text and its meta row, with nothing tied to the live chat. */
export const ReadOnlyMessage = ({ message }: Pick<ChatMessageProps, 'message'>) => {
  // A Run that ended without an answer; its card belongs to the live chat, and the Admin reads it on the Runs page.
  if (!message.content) return null;
  return (
    <div className="group/message mb-[26px]">
      <MarkdownContent content={message.content} />
      <MessageMeta message={message} />
    </div>
  );
};
