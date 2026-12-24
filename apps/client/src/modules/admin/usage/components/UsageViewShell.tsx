import { UsageDataFootnote } from '@/modules/admin/usage/components/UsageDataFootnote';
import { useUsageTableStore } from '@/modules/admin/usage/stores/useUsageTableStore';
import type { UsageViewShellProps } from '@/modules/admin/usage/types/types';
import { SkeletonList } from '@/shared/components/SkeletonList';
import { Skeleton } from '@/shared/components/ui/skeleton';
import { cn } from '@/shared/utils/cn';

const NOTE = 'px-5 text-base text-muted-foreground';
const GRID = 'grid gap-4 px-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,18rem)]';

/** What the Models and Runs views share: the states of their read, then a chart beside its ranked list, or a table. */
export const UsageViewShell = ({ text, query, content }: UsageViewShellProps) => {
  const { asTable, toggle } = useUsageTableStore();

  return (
    <section
      aria-label={text.dataLabel}
      aria-busy={query.isPlaceholderData}
      className={cn('flex flex-col transition-opacity', query.isPlaceholderData && 'opacity-60')}
    >
      {query.isError && <p className={NOTE}>{text.loadFailed}</p>}
      {query.isPending && (
        <output aria-label={text.loading} className={GRID}>
          <Skeleton className="h-[19rem] rounded-lg" />
          <div className="flex flex-col gap-2">
            <SkeletonList count={6} className="h-9" />
          </div>
        </output>
      )}
      {content === 'empty' && <p className={NOTE}>{text.empty}</p>}
      {content && content !== 'empty' && (
        <>
          {asTable ? (
            <div className="px-5">{content.table}</div>
          ) : (
            <div className={GRID}>{content.chart}</div>
          )}
          <UsageDataFootnote note={content.note} asTable={asTable} onToggle={toggle} />
        </>
      )}
    </section>
  );
};
