import { pointDelta, percentDelta } from '@/modules/admin/shared/utils/kpiDelta';
import { DASH } from '@/shared/utils/format/dash';
import { formatUsd } from '@/shared/utils/format/money';
import { formatCount } from '@/shared/utils/format/number';
import { formatPercent } from '@/shared/utils/format/percent';
import type { AdminOverview } from '@/libs/api/generated/model/adminOverview';
import type { OverviewTileData } from '@/modules/admin/overview/types/types';

export const overviewTiles = ({ kpis }: AdminOverview): OverviewTileData[] => {
  const counted = (
    id: 'dailyActiveUsers' | 'weeklyActiveUsers' | 'newRegistrations' | 'messagesSent',
  ) => ({
    id,
    value: formatCount(kpis[id].total, 1),
    delta: percentDelta(kpis[id].total, kpis[id].previousTotal),
    series: kpis[id].series,
  });
  const { guestConversion } = kpis;

  return [
    counted('dailyActiveUsers'),
    counted('weeklyActiveUsers'),
    counted('newRegistrations'),
    {
      id: 'guestConversion',
      value: guestConversion.rate === null ? DASH : formatPercent(guestConversion.rate),
      delta: pointDelta(guestConversion.rate, guestConversion.previousRate),
      series: guestConversion.series,
    },
    counted('messagesSent'),
    {
      id: 'estimatedSpend',
      value: formatUsd(kpis.estimatedSpend.total),
      delta: percentDelta(kpis.estimatedSpend.total, kpis.estimatedSpend.previousTotal),
      series: kpis.estimatedSpend.series,
    },
  ];
};
