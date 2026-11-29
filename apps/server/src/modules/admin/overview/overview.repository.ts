import { sql } from 'drizzle-orm';
import { db } from '@server/db';
import type { DayCount, OverviewCounts } from '@server/modules/admin/overview/overview.types';
import { operatorSpend } from '@server/modules/modelCall/modelCall.spend';
import { inDays } from '@server/utils/utcDays';

const countsByDay = async (query: ReturnType<typeof sql>): Promise<DayCount[]> => {
  const { rows } = await db.execute<DayCount>(query);
  return rows;
};

const modelCallRaw = { costUsd: sql.raw('cost_usd'), ownKey: sql.raw('own_key') };

export const adminOverviewRepository = {
  async overviewCounts(from: string, to: string): Promise<OverviewCounts> {
    const [dailyActive, weeklyActive, registrations, conversions, guests, messages, spend] =
      await Promise.all([
        countsByDay(sql`
          select to_char(m.created_at, 'YYYY-MM-DD') as day, count(distinct s.user_id)::int as count
          from messages m join sessions s on s.id = m.session_id
          where m.role = 'user' and ${inDays(sql.raw('m.created_at'), from, to)}
          group by 1`),
        countsByDay(sql`
          select to_char(d, 'YYYY-MM-DD') as day, count(distinct s.user_id)::int as count
          from generate_series(${from}::timestamp, ${to}::timestamp, interval '1 day') as d
          left join messages m on m.role = 'user'
            and m.created_at >= d - interval '6 days' and m.created_at < d + interval '1 day'
          left join sessions s on s.id = m.session_id
          group by d`),
        countsByDay(sql`
          select to_char(created_at, 'YYYY-MM-DD') as day, count(*)::int as count
          from users
          where not coalesce(is_anonymous, false) and ${inDays(sql.raw('created_at'), from, to)}
          group by 1`),
        // A Claim leaves no timestamp, so a conversion is a Registered account whose Sessions predate it, counted on the account's creation day.
        countsByDay(sql`
          select to_char(u.created_at, 'YYYY-MM-DD') as day, count(*)::int as count
          from users u
          where not coalesce(u.is_anonymous, false)
            and ${inDays(sql.raw('u.created_at'), from, to)}
            and exists (select 1 from sessions s where s.user_id = u.id and s.created_at < u.created_at)
          group by 1`),
        countsByDay(sql`
          select to_char(created_at, 'YYYY-MM-DD') as day, count(*)::int as count
          from users
          where coalesce(is_anonymous, false) and ${inDays(sql.raw('created_at'), from, to)}
          group by 1`),
        countsByDay(sql`
          select to_char(created_at, 'YYYY-MM-DD') as day, count(*)::int as count
          from messages
          where role = 'user' and ${inDays(sql.raw('created_at'), from, to)}
          group by 1`),
        // `count` carries estimated USD here, summed from the Model call ledger.
        countsByDay(sql`
          select to_char(created_at, 'YYYY-MM-DD') as day, ${operatorSpend(modelCallRaw)} as count
          from model_calls
          where ${inDays(sql.raw('created_at'), from, to)}
          group by 1`),
      ]);
    return { dailyActive, weeklyActive, registrations, conversions, guests, messages, spend };
  },
};
