import { SkeletonList } from '@/shared/components/SkeletonList';

// Shared by the Overview's first load and the admin pending shell, which lands on the Overview.
export const AdminTilesSkeleton = () => (
  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
    <SkeletonList count={6} className="h-[7.5rem] rounded-xl" />
  </div>
);
