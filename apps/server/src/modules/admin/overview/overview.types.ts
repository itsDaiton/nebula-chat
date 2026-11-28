import type { z } from 'zod';
import type { overviewQuerySchema } from '@server/modules/admin/overview/overview.validation';

export type OverviewRange = z.infer<typeof overviewQuerySchema>['range'];

export type OverviewQuery = z.infer<typeof overviewQuerySchema>;

export type DayCount = { day: string; count: number };

export type OverviewCounts = {
  dailyActive: DayCount[];
  weeklyActive: DayCount[];
  registrations: DayCount[];
  conversions: DayCount[];
  guests: DayCount[];
  messages: DayCount[];
  spend: DayCount[];
};
