import type { OverviewDayTableProps } from '@/modules/admin/overview/types/types';
import { resources } from '@/resources';
import { formatUtcDay } from '@/shared/utils/format/date';

const text = resources.admin.overview;

/** The chart's numbers for a screen reader; the wrapper hides them because a table ignores a clipped size. */
export const OverviewDayTable = ({ caption, days, figure }: OverviewDayTableProps) => (
  <div className="sr-only">
    <table>
      <caption>{caption}</caption>
      <thead>
        <tr>
          <th scope="col">{text.day}</th>
          <th scope="col">{text.value}</th>
        </tr>
      </thead>
      <tbody>
        {days.map((day, i) => (
          <tr key={day}>
            <th scope="row">{formatUtcDay(day)}</th>
            <td>{figure.formatDay(figure.series[i] ?? 0)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
