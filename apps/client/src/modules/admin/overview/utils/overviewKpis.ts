import { pointDelta, percentDelta } from '@/modules/admin/shared/utils/kpiDelta';
import { DASH } from '@/shared/utils/format/dash';
import { formatUsd } from '@/shared/utils/format/money';
import { formatCount } from '@/shared/utils/format/number';
import { formatPercent } from '@/shared/utils/format/percent';
import type { AdminOverview } from '@/libs/api/generated/model/adminOverview';
import type { OverviewFigureData, OverviewFigureId } from '@/modules/admin/overview/types/types';
import { OVERVIEW_FIGURES } from '@/modules/admin/overview/utils/overviewSearch';

const overviewFigure = (
  kpis: AdminOverview['kpis'],
  id: OverviewFigureId,
): Omit<OverviewFigureData, 'id'> => {
  if (id === 'guestConversion') {
    const { rate, previousRate, series } = kpis.guestConversion;
    return {
      value: rate === null ? DASH : formatPercent(rate),
      delta: pointDelta(rate, previousRate),
      series,
      formatDay: formatCount,
    };
  }
  const { total, previousTotal, series } = kpis[id];
  const isSpend = id === 'estimatedSpend';
  return {
    value: isSpend ? formatUsd(total) : formatCount(total, 1),
    delta: percentDelta(total, previousTotal),
    series,
    formatDay: isSpend ? formatUsd : formatCount,
  };
};

export const overviewFigures = ({ kpis }: AdminOverview): OverviewFigureData[] =>
  OVERVIEW_FIGURES.map((id) => ({ id, ...overviewFigure(kpis, id) }));
