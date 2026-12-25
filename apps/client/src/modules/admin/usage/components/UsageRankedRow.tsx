import { UsageRankIcon } from '@/modules/admin/usage/components/UsageRankIcon';
import type { UsageRankedRowProps } from '@/modules/admin/usage/types/types';
import { isPinnableKind } from '@/modules/admin/usage/utils/usagePin';
import { formatPercent } from '@/shared/utils/format/percent';
import { resources } from '@/resources';
import { ShareBar } from '@/shared/components/charts/ShareBar';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/components/ui/tooltip';
import { cn } from '@/shared/utils/cn';

const text = resources.admin.usage;

/** One Model in the ranked list: its value on the hovered day, its share, and a bar. Clicking pins it. */
export const UsageRankedRow = ({
  row,
  topShare,
  highlighted,
  pinned,
  formatValue,
  onPin,
  onOpenRuns,
}: UsageRankedRowProps) => {
  const pinnable = isPinnableKind(row.kind);
  const content = (
    <>
      <UsageRankIcon row={row} />
      <span className="truncate text-left">{row.label}</span>
      <span className="max-sm:order-last max-sm:col-span-full">
        <ShareBar share={topShare === 0 ? 0 : row.share / topShare} active={highlighted} />
      </span>
      <span className="text-right font-medium tabular-nums">{formatValue(row.value)}</span>
      <span className="text-right text-muted-foreground tabular-nums">
        {formatPercent(row.share)}
      </span>
    </>
  );
  const className = cn(
    'grid w-full grid-cols-[16px_minmax(0,1fr)_auto_50px] items-center gap-x-3 gap-y-1.5 rounded-md px-2.5 text-sm text-foreground-secondary',
    'max-sm:min-h-11 max-sm:py-2 sm:h-[31px] sm:grid-cols-[16px_150px_minmax(0,1fr)_56px_50px]',
    highlighted && 'text-foreground',
  );

  return pinnable ? (
    <button
      type="button"
      aria-pressed={pinned}
      aria-label={pinned ? text.unpin(row.label) : text.pin(row.label)}
      onClick={() => onPin(row.key)}
      className={cn(className, 'hover:bg-hover')}
    >
      {content}
    </button>
  ) : (
    <Tooltip>
      <TooltipTrigger
        render={
          row.kind === 'run' && onOpenRuns ? (
            <button
              type="button"
              onClick={onOpenRuns}
              className={cn(className, 'hover:bg-hover')}
            />
          ) : (
            <button type="button" aria-disabled className={cn(className)} />
          )
        }
      >
        {content}
      </TooltipTrigger>
      <TooltipContent side="left">
        {row.kind === 'run' ? text.runTooltip : (row.tooltip ?? text.otherTooltip)}
      </TooltipContent>
    </Tooltip>
  );
};
