import type { AdminOverview } from '@/libs/api/generated/model/adminOverview';
import type { GetAdminOverviewRange } from '@/libs/api/generated/model/getAdminOverviewRange';
import type { KpiDelta } from '@/modules/admin/shared/types/types';

export type OverviewTileData = {
  id: keyof AdminOverview['kpis'];
  value: string;
  delta: KpiDelta | null;
  series: number[];
};

export type OverviewTileProps = {
  label: string;
  range: GetAdminOverviewRange;
  value: string;
  delta: KpiDelta | null;
  series: number[];
};

export type OverviewRangeSwitchProps = {
  value: GetAdminOverviewRange;
  onChange: (range: GetAdminOverviewRange) => void;
};
