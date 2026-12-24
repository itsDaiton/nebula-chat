import type { AdminTableStatusProps } from '@/modules/admin/shared/types/types';
import { resources } from '@/resources';
import { SkeletonList } from '@/shared/components/SkeletonList';
import { Button } from '@/shared/components/ui/button';

/** What an admin table shows under its header while it has no rows: loading, a failed load with a retry, or empty. */
export const AdminTableStatus = ({
  isPending,
  isError,
  isEmpty,
  onRetry,
  text,
}: AdminTableStatusProps) => (
  <>
    {isPending && (
      <output aria-label={resources.admin.table.loading} className="flex flex-col">
        <SkeletonList count={8} className="mx-5 my-2 h-6" />
      </output>
    )}
    {isError && (
      <div role="alert" className="flex flex-col items-center gap-3 px-6 py-12 text-center">
        <p className="text-base text-destructive">{text.loadFailed}</p>
        <Button variant="outline" size="sm" onClick={onRetry}>
          {resources.admin.table.retry}
        </Button>
      </div>
    )}
    {isEmpty && (
      <div className="px-6 py-12 text-center">
        <p className="text-base">{text.empty}</p>
        <p className="mt-2 text-xs text-muted-foreground">{text.emptyHint}</p>
      </div>
    )}
  </>
);
