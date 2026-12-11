import type { UsageViewShellProps } from '@/modules/admin/usage/types/types';
import { SkeletonList } from '@/shared/components/SkeletonList';
import { Skeleton } from '@/shared/components/ui/skeleton';
import { cn } from '@/shared/utils/cn';

const note = 'px-5 text-sm text-muted-foreground';

/** What the Models and Runs views share: the busy section, the error, the loading skeleton and the empty note around their data. */
export const UsageViewShell = ({
  label,
  loadingLabel,
  errorText,
  emptyText,
  isPending,
  isError,
  isStale,
  isEmpty,
  children,
}: UsageViewShellProps) => (
  <section
    aria-label={label}
    aria-busy={isStale}
    className={cn('flex flex-col transition-opacity', isStale && 'opacity-60')}
  >
    {isError && <p className={note}>{errorText}</p>}
    {isPending && (
      <output
        aria-label={loadingLabel}
        className="grid gap-4 px-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,18rem)]"
      >
        <Skeleton className="h-[19rem] rounded-xl" />
        <div className="flex flex-col gap-2">
          <SkeletonList count={6} className="h-9" />
        </div>
      </output>
    )}
    {isEmpty && <p className={note}>{emptyText}</p>}
    {children}
  </section>
);
