import { and, eq, ilike, isNotNull, isNull, sql } from 'drizzle-orm';
import { sessions, users } from '@nebula-chat/db';
import { db } from '@server/db';
import { adminSessionColumns } from '@server/modules/admin/sessions/sessions.columns';
import type { SessionFilters } from '@server/modules/admin/sessions/sessions.types';
import { directionOf, keysetAfter, slicePage } from '@server/utils/query/pagination';
import { containsPattern } from '@server/utils/query/search';

export const adminSessionsRepository = {
  // Admin reads are not owner-scoped; archived Sessions are included and marked.
  async findSession(id: string) {
    const [row] = await db.select(adminSessionColumns).from(sessions).where(eq(sessions.id, id));
    return row ?? null;
  },
  // Listing is not a content read, so it is not audited; archived Sessions are included unless filtered out.
  async listSessions(filters: SessionFilters, limit: number, cursor?: string) {
    const cursorFilter = cursor
      ? keysetAfter(
          filters.order,
          [sessions.updatedAt, sessions.id],
          sql`select ${sessions.updatedAt}, ${sessions.id} from ${sessions} where ${sessions.id} = ${cursor}`,
        )
      : undefined;
    let archivedFilter;
    if (filters.archived !== undefined) {
      archivedFilter = filters.archived
        ? isNotNull(sessions.archivedAt)
        : isNull(sessions.archivedAt);
    }

    const direction = directionOf(filters.order);
    const rows = await db
      .select({
        ...adminSessionColumns,
        owner: { id: users.id, name: users.name },
      })
      .from(sessions)
      .innerJoin(users, eq(users.id, sessions.userId))
      .where(
        and(
          filters.search ? ilike(sessions.title, containsPattern(filters.search)) : undefined,
          filters.userId ? eq(sessions.userId, filters.userId) : undefined,
          filters.model ? eq(sessions.model, filters.model) : undefined,
          archivedFilter,
          cursorFilter,
        ),
      )
      .orderBy(direction(sessions.updatedAt), direction(sessions.id))
      .limit(limit + 1);

    const { items, nextCursor, hasMore } = slicePage(rows, limit);
    return { sessions: items, nextCursor, hasMore };
  },
};
