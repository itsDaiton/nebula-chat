import { UsageDataFootnote } from '@/modules/admin/usage/components/UsageDataFootnote';
import { useUsageTableStore } from '@/modules/admin/usage/stores/useUsageTableStore';
import type { UsageViewShellProps } from '@/modules/admin/usage/types/types';
import { SkeletonList } from '@/shared/components/SkeletonList';
import { Skeleton } from '@/shared/components/ui/skeleton';
import { cn } from '@/shared/utils/cn';

const NOTE = 'text-base text-muted-foreground';
const STACK = 'flex flex-col gap-4';

/** What the Models and Runs views share: the states of their read, then a chart over its ranked list, or a table. */
export const UsageViewShell = ({ text, query, content }: UsageViewShellProps) => {
  const { asTable, toggle } = useUsageTableStore();

  return (
    <section
      aria-label={text.dataLabel}
      aria-busy={query.isPlaceholderData}
      className={cn(
        'flex flex-col px-4 transition-opacity sm:px-6',
        query.isPlaceholderData && 'opacity-60',
      )}
    >
      {query.isError && <p className={NOTE}>{text.loadFailed}</p>}
      {query.isPending && (
        <output aria-label={text.loading} className={STACK}>
          <Skeleton className="h-[300px] rounded-lg" />
          <div className="flex flex-col gap-2">
            <SkeletonList count={6} className="h-6" />
          </div>
        </output>
      )}
      {content === 'empty' && <p className={NOTE}>{text.empty}</p>}
      {content && content !== 'empty' && (
        <>
          {asTable ? content.table : <div className={STACK}>{content.chart}</div>}
          <UsageDataFootnote note={content.note} asTable={asTable} onToggle={toggle} />
        </>
      )}
    </section>
  );
};
