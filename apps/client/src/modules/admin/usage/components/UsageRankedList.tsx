import { ChevronRightIcon } from 'lucide-react';
import { UsageRankedRow } from '@/modules/admin/usage/components/UsageRankedRow';
import type { UsageRankedListProps } from '@/modules/admin/usage/types/types';
import { resources } from '@/resources';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/shared/components/ui/collapsible';

const text = resources.admin.usage;

/** Models ranked for the hovered day; the Other bucket is collapsed until opened. */
export const UsageRankedList = ({
  rows,
  dayLabel,
  highlighted,
  pinned,
  formatValue,
  onPin,
  onOpenRuns,
}: UsageRankedListProps) => {
  const shared = {
    topShare: Math.max(...rows.map(({ share }) => share)),
    formatValue,
    onPin,
    onOpenRuns,
  };

  return (
    <div className="-mx-2.5 flex min-w-0 flex-col">
      <div className="flex justify-between px-2.5 pb-1 text-xs text-muted-foreground">
        <span>{dayLabel}</span>
        <span>{text.shareOfDay}</span>
      </div>
      {rows.map((row) =>
        row.kind === 'other' ? (
          <Collapsible key={row.key}>
            <div className="relative flex items-start">
              <CollapsibleTrigger
                aria-label={text.expandOther}
                className="grid shrink-0 place-items-center rounded-sm text-muted-foreground max-sm:size-11 sm:absolute sm:top-[5px] sm:left-2 sm:size-5"
              >
                <ChevronRightIcon className="size-3.5" />
              </CollapsibleTrigger>
              <div className="min-w-0 grow">
                <UsageRankedRow row={row} highlighted={false} pinned={false} {...shared} />
              </div>
            </div>
            <CollapsibleContent className="sm:pl-7">
              {row.members.map((member) => (
                <UsageRankedRow
                  key={member.key}
                  row={member}
                  highlighted={member.key === highlighted}
                  pinned={member.key === pinned}
                  {...shared}
                />
              ))}
            </CollapsibleContent>
          </Collapsible>
        ) : (
          <UsageRankedRow
            key={row.key}
            row={row}
            highlighted={row.key === highlighted}
            pinned={row.key === pinned}
            {...shared}
          />
        ),
      )}
    </div>
  );
};
