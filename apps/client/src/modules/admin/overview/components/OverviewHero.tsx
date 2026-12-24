import { OverviewDayTable } from '@/modules/admin/overview/components/OverviewDayTable';
import type { OverviewHeroProps } from '@/modules/admin/overview/types/types';
import { AdminDelta } from '@/modules/admin/shared/components/AdminDelta';
import { resources } from '@/resources';
import { AreaChart } from '@/shared/components/charts/AreaChart';
import { useIsDesktop } from '@/shared/hooks/useIsDesktop';
import { formatUtcDay } from '@/shared/utils/format/date';

const text = resources.admin.overview;

/** The selected figure, large, over its daily chart. */
export const OverviewHero = ({ figure, overview }: OverviewHeroProps) => {
  const isDesktop = useIsDesktop();
  const { days } = overview;
  const chartLabel = text.charts[figure.id];

  return (
    <div className="relative flex flex-col gap-3.5">
      <div>
        <p className="text-muted-foreground">{text.tiles[figure.id]}</p>
        <p className="text-3xl leading-[1.15] font-medium tracking-[-0.045em] tabular-nums">
          {figure.value}
        </p>
        <div className="flex flex-wrap items-baseline gap-x-1">
          <AdminDelta delta={figure.delta} />
          <span className="text-muted-foreground">{text.previousDays(days.length)}</span>
        </div>
        {/* The one figure whose days are not its own unit: a rate over the range, counts per day. */}
        {figure.id === 'guestConversion' && (
          <p className="text-sm text-muted-foreground">{text.conversionNote}</p>
        )}
      </div>
      <AreaChart
        dates={days}
        values={figure.series}
        height={isDesktop ? 290 : 200}
        ariaLabel={chartLabel}
        formatValue={figure.formatDay}
        formatDate={formatUtcDay}
      />
      <OverviewDayTable caption={chartLabel} days={days} figure={figure} />
    </div>
  );
};
