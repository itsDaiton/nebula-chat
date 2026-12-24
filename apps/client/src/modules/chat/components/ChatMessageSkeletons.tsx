import { Skeleton } from '@/shared/components/ui/skeleton';

/** A loading Session in the shape of a conversation: a user bubble, then an answer around a block. */
export const ChatMessageSkeletons = () => (
  <>
    <div className="mb-7 flex justify-end">
      <Skeleton className="h-11 w-80 max-w-[85%] rounded-xl" />
    </div>
    <div className="flex flex-col gap-3.5">
      <Skeleton className="h-3 w-[96%]" />
      <Skeleton className="h-3 w-[88%]" />
      <Skeleton className="h-3 w-[62%]" />
      <Skeleton className="h-[150px] w-full rounded-lg" />
      <Skeleton className="h-3 w-[92%]" />
      <Skeleton className="h-3 w-[70%]" />
    </div>
  </>
);
