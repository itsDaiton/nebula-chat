import { adminOverviewRepository } from '@server/modules/admin/overview/overview.repository';
import type { DayCount, OverviewRange } from '@server/modules/admin/overview/overview.types';
import { ratio, sum } from '@server/utils/stats';
import { daysOf, firstDay, lastDay, zeroFill } from '@server/utils/time/utcDays';

// One decimal, so a quiet range doesn't round to 0 and hide its activity.
const mean = (values: number[]) => Math.round((sum(values) / values.length) * 10) / 10;

// Splits a counted-days list into the previous period and the range, zero-filling days without rows.
const splitPeriods = (rows: DayCount[], days: string[], previousDays: string[]) => {
  const byDay = new Map(rows.map(({ day, count }) => [day, count]));
  return { series: zeroFill(byDay, days), previous: zeroFill(byDay, previousDays) };
};

export const adminOverviewService = {
  async getOverview(range: OverviewRange, now = new Date()) {
    const days = daysOf(range, now);
    const previousDays = daysOf(range, now, days.length);
    const counts = await adminOverviewRepository.overviewCounts(
      firstDay(previousDays),
      lastDay(days),
    );

    const summed = (rows: DayCount[]) => {
      const { series, previous } = splitPeriods(rows, days, previousDays);
      return { total: sum(series), previousTotal: sum(previous), series };
    };
    const daily = splitPeriods(counts.dailyActive, days, previousDays);
    const weekly = splitPeriods(counts.weeklyActive, days, previousDays);
    const conversions = summed(counts.conversions);
    const guests = summed(counts.guests);

    return {
      range,
      days,
      kpis: {
        dailyActiveUsers: {
          total: mean(daily.series),
          previousTotal: mean(daily.previous),
          series: daily.series,
        },
        weeklyActiveUsers: {
          total: weekly.series.at(-1) ?? 0,
          previousTotal: weekly.previous.at(-1) ?? 0,
          series: weekly.series,
        },
        newRegistrations: summed(counts.registrations),
        messagesSent: summed(counts.messages),
        estimatedSpend: summed(counts.spend),
        guestConversion: {
          conversions: conversions.total,
          previousConversions: conversions.previousTotal,
          rate: ratio(conversions.total, conversions.total + guests.total),
          previousRate: ratio(
            conversions.previousTotal,
            conversions.previousTotal + guests.previousTotal,
          ),
          series: conversions.series,
        },
      },
    };
  },
};
