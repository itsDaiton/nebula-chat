import { AdminFigures } from '@/modules/admin/shared/components/AdminFigures';
import { SkeletonList } from '@/shared/components/SkeletonList';
import { Skeleton } from '@/shared/components/ui/skeleton';

// Shared by the Overview's first load and the admin pending shell, which lands on the Overview.
export const AdminOverviewSkeleton = () => (
  <div className="flex flex-col gap-3.5">
    <Skeleton className="h-24 w-44" />
    <Skeleton className="h-[200px] rounded-lg lg:h-[290px]" />
    <AdminFigures>
      <SkeletonList count={6} className="h-[94px] rounded-lg" />
    </AdminFigures>
  </div>
);
