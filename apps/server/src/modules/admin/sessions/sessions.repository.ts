import { and, asc, desc, eq, isNotNull, isNull, sql } from 'drizzle-orm';
import { sessions, users } from '@nebula-chat/db';
import { db } from '@server/db';
import { adminSessionColumns } from '@server/modules/admin/sessions/sessions.columns';
import type { SessionFilters } from '@server/modules/admin/sessions/sessions.types';

const sessionSearchFilter = (search: string) => {
  const escaped = search.replace(/[\\%_]/g, String.raw`\$&`);
  const pattern = `%${escaped}%`;
  return sql`${sessions.title} ilike ${pattern}`;
};

export const adminSessionsRepository = {
  // Admin reads are not owner-scoped; archived Sessions are included and marked.
  async findSession(id: string) {
    const [row] = await db.select(adminSessionColumns).from(sessions).where(eq(sessions.id, id));
    return row ?? null;
  },
  // Listing is not a content read, so it is not audited; archived Sessions are included unless filtered out.
  async listSessions(filters: SessionFilters, limit: number, cursor?: string) {
    const after = filters.order === 'asc' ? sql.raw('>') : sql.raw('<');
    // Compared in SQL against the cursor row, so no timestamp is rounded to milliseconds on the way through JS.
    const cursorFilter = cursor
      ? sql`(${sessions.updatedAt}, ${sessions.id}) ${after} (select ${sessions.updatedAt}, ${sessions.id} from ${sessions} where ${sessions.id} = ${cursor})`
      : undefined;
    let archivedFilter;
    if (filters.archived !== undefined) {
      archivedFilter = filters.archived
        ? isNotNull(sessions.archivedAt)
        : isNull(sessions.archivedAt);
    }

    const direction = filters.order === 'asc' ? asc : desc;
    const rows = await db
      .select({
        ...adminSessionColumns,
        owner: { id: users.id, name: users.name },
      })
      .from(sessions)
      .innerJoin(users, eq(users.id, sessions.userId))
      .where(
        and(
          filters.search ? sessionSearchFilter(filters.search) : undefined,
          filters.userId ? eq(sessions.userId, filters.userId) : undefined,
          filters.model ? eq(sessions.model, filters.model) : undefined,
          archivedFilter,
          cursorFilter,
        ),
      )
      .orderBy(direction(sessions.updatedAt), direction(sessions.id))
      .limit(limit + 1);

    const hasMore = rows.length > limit;
    const page = hasMore ? rows.slice(0, -1) : rows;
    const nextCursor = hasMore ? (page.at(-1)?.id ?? null) : null;

    return { sessions: page, nextCursor, hasMore };
  },
};
