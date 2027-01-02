import { z } from 'zod';
import { MAX_RANGE_DAYS, RANGES, rangeQuery } from '@server/utils/time/utcDays';

export const overviewQuerySchema = z.object({ range: rangeQuery });

const kpiSchema = z.object({
  total: z.number().describe('The value over the range'),
  previousTotal: z.number().describe('The same value over the period just before the range'),
  series: z
    .array(z.number())
    .max(MAX_RANGE_DAYS)
    .describe('One value per day of the range, oldest first'),
});

export const overviewSchema = z
  .object({
    range: z.enum(RANGES),
    days: z
      .array(z.string())
      .max(MAX_RANGE_DAYS)
      .describe('The UTC days of the range, oldest first, as `YYYY-MM-DD`'),
    kpis: z.object({
      dailyActiveUsers: kpiSchema.describe(
        '`total` is the mean of the daily counts, to one decimal',
      ),
      weeklyActiveUsers: kpiSchema.describe(
        'Each day counts the Users active in the 7 days ending on it; `total` is the last day',
      ),
      newRegistrations: kpiSchema,
      messagesSent: kpiSchema,
      estimatedSpend: kpiSchema.describe(
        'Estimated USD from the Model call ledger, summed over each day of the range',
      ),
      guestConversion: z.object({
        conversions: z.number(),
        previousConversions: z.number(),
        rate: z
          .number()
          .nullable()
          .describe(
            'Conversions over conversions plus Guests created in the range; `null` with neither',
          ),
        previousRate: z.number().nullable(),
        series: z
          .array(z.number())
          .max(MAX_RANGE_DAYS)
          .describe('Conversions per day, oldest first'),
      }),
    }),
  })
  .meta({ id: 'AdminOverview' });
