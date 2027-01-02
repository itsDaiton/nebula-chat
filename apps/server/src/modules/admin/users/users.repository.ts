import { and, desc, eq, ilike, or, sql } from 'drizzle-orm';
import { sessions, users } from '@nebula-chat/db';
import { db } from '@server/db';
import { adminSessionColumns } from '@server/modules/admin/sessions/sessions.columns';
import {
  isBannedSql,
  isGuestSql,
  notBannedSql,
  statusFilters,
} from '@server/modules/admin/users/users.status';
import type { UserFilters } from '@server/modules/admin/users/users.types';
import { directionOf, keysetAfter, slicePage } from '@server/utils/query/pagination';
import { containsPattern } from '@server/utils/query/search';

const userSummaryColumns = {
  id: users.id,
  email: users.email,
  name: users.name,
  emailVerified: users.emailVerified,
  isAnonymous: users.isAnonymous,
  banned: users.banned,
  banExpires: users.banExpires,
  role: users.role,
  twoFactorEnabled: users.twoFactorEnabled,
  pendingDeletionAt: users.pendingDeletionAt,
  createdAt: users.createdAt,
  updatedAt: users.updatedAt,
};

// Drizzle drops qualifiers in a single-table select, so columns are qualified by hand (a bare `id` is ambiguous).
// Correlated, so only the page's rows are counted unless the list sorts by it.
const messagesSent = sql<number>`(
  select count(*)::int from "messages"
  inner join "sessions" on "sessions"."id" = "messages"."session_id"
  where "sessions"."user_id" = "users"."id" and "messages"."role" = 'user'
)`;

const sessionsCount = sql<number>`(select count(*)::int from "sessions" where "sessions"."user_id" = "users"."id")`;

const sortKeys = {
  createdAt: users.createdAt,
  lastActiveAt: users.updatedAt,
  messagesSent,
};

const bannedFilter = (banned: boolean | undefined) => {
  if (banned === undefined) return undefined;
  return banned ? isBannedSql() : notBannedSql();
};

const searchFilter = (search: string) => {
  const pattern = containsPattern(search);
  return or(ilike(users.name, pattern), ilike(users.email, pattern));
};

export const adminUsersRepository = {
  async listUsers(filters: UserFilters, limit: number, cursor?: string) {
    const sortKey = sortKeys[filters.sortBy];
    const cursorFilter = cursor
      ? keysetAfter(
          filters.order,
          [sortKey, users.id],
          sql`select ${sortKey}, ${users.id} from ${users} where ${users.id} = ${cursor}`,
        )
      : undefined;

    const direction = directionOf(filters.order);
    const rows = await db
      .select({ ...userSummaryColumns, messagesSent, sessionsCount })
      .from(users)
      .where(
        and(
          // Guests far outnumber Registered users, so they are listed only when asked for.
          filters.status
            ? or(...filters.status.map((status) => statusFilters[status]()))
            : sql`not ${isGuestSql}`,
          filters.role ? eq(users.role, filters.role) : undefined,
          bannedFilter(filters.banned),
          filters.search ? searchFilter(filters.search) : undefined,
          cursorFilter,
        ),
      )
      .orderBy(direction(sortKey), direction(users.id))
      .limit(limit + 1);

    const { items, nextCursor, hasMore } = slicePage(rows, limit);
    return { users: items, nextCursor, hasMore };
  },
  async findUserDetail(id: string) {
    const [row] = await db
      .select({
        ...userSummaryColumns,
        messagesSent,
        sessionsCount,
        banReason: users.banReason,
        banNote: users.banNote,
      })
      .from(users)
      .where(eq(users.id, id));
    return row ?? null;
  },
  async exists(id: string) {
    const [row] = await db.select({ id: users.id }).from(users).where(eq(users.id, id));
    return row !== undefined;
  },
  async listUserSessions(userId: string, limit: number, cursor?: string) {
    const cursorFilter = cursor
      ? keysetAfter(
          'desc',
          [sessions.createdAt, sessions.id],
          sql`select ${sessions.createdAt}, ${sessions.id} from ${sessions} where ${sessions.id} = ${cursor} and ${sessions.userId} = ${userId}`,
        )
      : undefined;

    const rows = await db
      .select(adminSessionColumns)
      .from(sessions)
      .where(and(eq(sessions.userId, userId), cursorFilter))
      .orderBy(desc(sessions.createdAt), desc(sessions.id))
      .limit(limit + 1);

    const { items, nextCursor, hasMore } = slicePage(rows, limit);
    return { sessions: items, nextCursor, hasMore };
  },
};
