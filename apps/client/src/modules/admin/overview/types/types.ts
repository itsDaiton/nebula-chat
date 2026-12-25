import type { AdminOverview } from '@/libs/api/generated/model/adminOverview';
import type { OVERVIEW_FIGURES } from '@/modules/admin/overview/utils/overviewSearch';
import type { KpiDelta } from '@/modules/admin/shared/types/types';

export type OverviewFigureId = (typeof OVERVIEW_FIGURES)[number];

export type OverviewFigureData = {
  id: OverviewFigureId;
  value: string;
  delta: KpiDelta | null;
  series: number[];
  formatDay: (value: number) => string;
};

export type OverviewHeroProps = { figure: OverviewFigureData; overview: AdminOverview };

export type OverviewDayTableProps = {
  caption: string;
  days: readonly string[];
  figure: OverviewFigureData;
};
