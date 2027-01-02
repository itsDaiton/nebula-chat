import { z } from 'zod';
import type { AdminOverviewKpis } from '@/libs/api/generated/model/adminOverviewKpis';
import { GetAdminOverviewRange } from '@/libs/api/generated/model/getAdminOverviewRange';
import { optionalSearchEnum } from '@/routing/searchParams';

/** The figures in the order they are shown; the page opens on the first. */
export const OVERVIEW_FIGURES = [
  'messagesSent',
  'dailyActiveUsers',
  'weeklyActiveUsers',
  'newRegistrations',
  'guestConversion',
  'estimatedSpend',
] as const satisfies readonly (keyof AdminOverviewKpis)[];

export const overviewSearchSchema = z.object({
  range: optionalSearchEnum(Object.values(GetAdminOverviewRange)),
  figure: optionalSearchEnum(OVERVIEW_FIGURES),
});
