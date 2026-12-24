import { AdminFigures } from '@/modules/admin/shared/components/AdminFigures';
import { OVERVIEW_FIGURES } from '@/modules/admin/overview/utils/overviewSearch';
import { SkeletonList } from '@/shared/components/SkeletonList';
import { Skeleton } from '@/shared/components/ui/skeleton';

export const OverviewSkeleton = () => (
  <div className="flex flex-col gap-3.5">
    <Skeleton className="h-24 w-44" />
    <Skeleton className="h-[200px] rounded-lg lg:h-[290px]" />
    <AdminFigures>
      <SkeletonList count={OVERVIEW_FIGURES.length} className="h-[94px] rounded-lg" />
    </AdminFigures>
  </div>
);
