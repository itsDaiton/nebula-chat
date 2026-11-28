import { and, asc, desc, eq, lt, or, sql } from 'drizzle-orm';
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
  const escaped = search.replace(/[\\%_]/g, String.raw`\$&`);
  const pattern = `%${escaped}%`;
  return or(sql`${users.name} ilike ${pattern}`, sql`${users.email} ilike ${pattern}`);
};

export const adminUsersRepository = {
  async listUsers(filters: UserFilters, limit: number, cursor?: string) {
    const sortKey = sortKeys[filters.sortBy];
    const after = filters.order === 'asc' ? sql.raw('>') : sql.raw('<');
    // Compared in SQL against the cursor row, so no timestamp is rounded to milliseconds on the way through JS.
    const cursorFilter = cursor
      ? sql`(${sortKey}, ${users.id}) ${after} (select ${sortKey}, ${users.id} from ${users} where ${users.id} = ${cursor})`
      : undefined;

    const direction = filters.order === 'asc' ? asc : desc;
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

    const hasMore = rows.length > limit;
    const page = hasMore ? rows.slice(0, -1) : rows;
    const nextCursor = hasMore ? (page.at(-1)?.id ?? null) : null;

    return { users: page, nextCursor, hasMore };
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
    let cursorFilter;
    if (cursor) {
      const [cursorRow] = await db
        .select({ createdAt: sessions.createdAt, id: sessions.id })
        .from(sessions)
        .where(and(eq(sessions.id, cursor), eq(sessions.userId, userId)));
      cursorFilter = cursorRow
        ? or(
            lt(sessions.createdAt, cursorRow.createdAt),
            and(eq(sessions.createdAt, cursorRow.createdAt), lt(sessions.id, cursorRow.id)),
          )
        : undefined;
    }

    const rows = await db
      .select(adminSessionColumns)
      .from(sessions)
      .where(and(eq(sessions.userId, userId), cursorFilter))
      .orderBy(desc(sessions.createdAt), desc(sessions.id))
      .limit(limit + 1);

    const hasMore = rows.length > limit;
    const page = hasMore ? rows.slice(0, -1) : rows;
    const nextCursor = hasMore ? (page.at(-1)?.id ?? null) : null;

    return { sessions: page, nextCursor, hasMore };
  },
};
