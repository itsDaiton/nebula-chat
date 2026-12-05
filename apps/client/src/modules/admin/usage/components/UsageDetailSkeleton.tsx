import type { UsageDetailSkeletonProps } from '@/modules/admin/usage/types/types';
import { Skeleton } from '@/shared/components/ui/skeleton';

/** The detail body's rows and trend line while a day's detail loads. */
export const UsageDetailSkeleton = ({ label }: UsageDetailSkeletonProps) => (
  <output aria-label={label} className="flex flex-col gap-3">
    <Skeleton className="h-28" />
    <Skeleton className="h-14" />
  </output>
);
