import type { UsageDayTableProps } from '@/modules/admin/usage/types/types';
import { formatUtcDay } from '@/shared/utils/format/date';
import { resources } from '@/resources';

export const UsageDayTable = ({ caption, days, columns }: UsageDayTableProps) => (
  <div className="max-h-96 overflow-auto">
    <table className="w-full border-collapse text-sm">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr className="text-left text-muted-foreground">
          <th scope="col" className="sticky top-0 bg-panel py-2 pr-3 font-normal">
            {resources.admin.usage.day}
          </th>
          {columns.map(({ key, label }) => (
            <th
              key={key}
              scope="col"
              className="sticky top-0 bg-panel px-3 py-2 text-right font-normal"
            >
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {days.map((day, i) => (
          <tr key={day} className="border-t border-border">
            <th scope="row" className="py-1.5 pr-3 text-left font-normal whitespace-nowrap">
              {formatUtcDay(day)}
            </th>
            {columns.map(({ key, cell }) => (
              <td key={key} className="px-3 py-1.5 text-right tabular-nums">
                {cell(i)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
