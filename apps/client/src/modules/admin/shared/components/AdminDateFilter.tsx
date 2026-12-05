import { CalendarIcon } from 'lucide-react';
import { AdminFilterChip } from '@/modules/admin/shared/components/AdminFilterChip';
import type { AdminDateFilterProps } from '@/modules/admin/shared/types/types';
import { formatUtcDay } from '@/shared/utils/format/date';
import { FILTER_CHIP_TRIGGER } from '@/modules/admin/shared/utils/filterChipTrigger';
import { resources } from '@/resources';
import { Input } from '@/shared/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/components/ui/popover';

const { filter: text } = resources.admin.audit;

const rangeLabel = (from?: string, to?: string) => {
  if (from && to) return `${formatUtcDay(from)} – ${formatUtcDay(to)}`;
  if (from) return text.fromDay(formatUtcDay(from));
  if (to) return text.untilDay(formatUtcDay(to));
  return text.dates;
};

/** The days an entry may fall on, chosen in a popover and shown as one range. */
export const AdminDateFilter = ({ from, to, onChange }: AdminDateFilterProps) => (
  <AdminFilterChip
    active={Boolean(from || to)}
    dashed
    clearLabel={text.clear(text.dates)}
    onClear={() => onChange({ from: undefined, to: undefined })}
  >
    <Popover>
      <PopoverTrigger className={FILTER_CHIP_TRIGGER}>
        <CalendarIcon />
        {rangeLabel(from, to)}
      </PopoverTrigger>
      <PopoverContent align="start" className="flex w-auto gap-3 p-3">
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          {text.from}
          <Input
            type="date"
            value={from ?? ''}
            max={to}
            onChange={(event) => onChange({ from: event.target.value || undefined })}
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          {text.to}
          <Input
            type="date"
            value={to ?? ''}
            min={from}
            onChange={(event) => onChange({ to: event.target.value || undefined })}
          />
        </label>
      </PopoverContent>
    </Popover>
  </AdminFilterChip>
);
