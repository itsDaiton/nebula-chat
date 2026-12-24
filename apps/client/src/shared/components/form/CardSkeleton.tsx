import type { CardSkeletonProps } from '@/shared/types/types';
import { Skeleton } from '@/shared/components/ui/skeleton';

/** A result card's shape (icon, heading, message, action) while its session or request loads. */
export const CardSkeleton = ({ label }: CardSkeletonProps) => (
  <output aria-label={label} className="flex flex-col">
    <Skeleton className="size-5" />
    <Skeleton className="mt-5 h-6 w-40" />
    <Skeleton className="mt-2 h-9" />
    <Skeleton className="mt-5 h-9 rounded-md max-sm:h-11" />
  </output>
);
