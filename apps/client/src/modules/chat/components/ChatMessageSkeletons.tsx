import { ChatMessageSkeleton } from '@/modules/chat/components/ChatMessageSkeleton';

export const ChatMessageSkeletons = ({ count = 5 }: { count?: number }) => (
  <>
    {Array.from({ length: count }, (_, index) => (
      <ChatMessageSkeleton key={index} isUser={index % 2 === 0} />
    ))}
  </>
);
