import { Skeleton } from '@/shared/components/ui/skeleton';
import type { SkeletonListProps } from '@/shared/types/types';

/** A fixed run of identical placeholders; the list never reorders, so the index is the key. */
export const SkeletonList = ({ count, className }: SkeletonListProps) =>
  Array.from({ length: count }, (_, index) => <Skeleton key={index} className={className} />);
