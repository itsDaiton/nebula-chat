import { parse } from 'date-fns';
import { CalendarIcon } from 'lucide-react';
import { FilterChip } from '@/modules/admin/shared/components/filters/FilterChip';
import type { DateFilterProps } from '@/modules/admin/shared/types/types';
import { localDayKey } from '@/shared/utils/dayKey';
import { formatUtcDay } from '@/shared/utils/format/date';
import { FILTER_CHIP_TRIGGER } from '@/modules/admin/shared/utils/filters/chipTrigger';
import { resources } from '@/resources';
import { Calendar } from '@/shared/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/components/ui/popover';

const { filter: text } = resources.admin.audit;

const rangeLabel = (from?: string, to?: string) => {
  if (from && from === to) return formatUtcDay(from);
  if (from && to) return text.range(formatUtcDay(from), formatUtcDay(to));
  if (from) return text.fromDay(formatUtcDay(from));
  if (to) return text.untilDay(formatUtcDay(to));
  return text.dates;
};

const toDay = (key: string | undefined) => (key ? parse(key, 'yyyy-MM-dd', new Date()) : undefined);

/** The days an entry may fall on, chosen on a calendar in a popover and shown as one range. */
export const DateFilter = ({ from, to, onChange }: DateFilterProps) => (
  <FilterChip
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
      <PopoverContent align="start" className="w-auto p-0">
        <Calendar
          mode="range"
          selected={from || to ? { from: toDay(from), to: toDay(to) } : undefined}
          defaultMonth={toDay(from ?? to)}
          onSelect={(range) =>
            onChange({
              from: range?.from ? localDayKey(range.from) : undefined,
              to: range?.to ? localDayKey(range.to) : undefined,
            })
          }
        />
      </PopoverContent>
    </Popover>
  </FilterChip>
);
