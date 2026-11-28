import type { AuthCardSkeletonProps } from '@/modules/auth/types/types';
import { Skeleton } from '@/shared/components/ui/skeleton';

/** A status card's shape (heading, message, action) while its session or request loads. */
export const AuthCardSkeleton = ({ label }: AuthCardSkeletonProps) => (
  <output aria-label={label} className="flex flex-col gap-4">
    <Skeleton className="h-6 w-40" />
    <Skeleton className="h-16" />
    <Skeleton className="h-10 rounded-lg" />
  </output>
);
