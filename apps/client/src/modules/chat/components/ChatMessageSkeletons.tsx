import { Skeleton } from '@/shared/components/ui/skeleton';

/** Placeholder rows for a loading Session, alternating a user bubble and an assistant reply. */
export const ChatMessageSkeletons = ({ count = 5 }: { count?: number }) =>
  Array.from({ length: count }, (_, index) =>
    index % 2 === 0 ? (
      <div key={index} className="mt-1.5 mb-[22px] flex justify-end">
        <Skeleton className="h-10 w-3/5 rounded-[18px_18px_6px_18px]" />
      </div>
    ) : (
      <div key={index} className="mb-[26px] space-y-2.5">
        <Skeleton className="h-4 w-11/12" />
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="h-4 w-9/12" />
      </div>
    ),
  );
