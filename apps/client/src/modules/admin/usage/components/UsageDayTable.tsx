import type { UsageDayTableProps } from '@/modules/admin/usage/types/types';
import { formatUtcDay } from '@/shared/utils/format/date';
import { resources } from '@/resources';

/** A usage chart's data as a table: a day per row, a column per series. */
export const UsageDayTable = ({ caption, days, columns }: UsageDayTableProps) => (
  <div className="max-h-96 overflow-auto rounded-xl border border-border">
    <table className="w-full border-collapse text-[12.5px]">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr className="text-left text-muted-foreground">
          <th scope="col" className="sticky top-0 bg-panel px-3 py-2 font-medium">
            {resources.admin.usage.day}
          </th>
          {columns.map(({ key, label }) => (
            <th
              key={key}
              scope="col"
              className="sticky top-0 bg-panel px-3 py-2 text-right font-medium"
            >
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {days.map((day, i) => (
          <tr key={day} className="border-t border-border">
            <th scope="row" className="px-3 py-1.5 text-left font-normal">
              {formatUtcDay(day)}
            </th>
            {columns.map(({ key, cell }) => (
              <td key={key} className="px-3 py-1.5 text-right font-mono tabular-nums">
                {cell(i)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
