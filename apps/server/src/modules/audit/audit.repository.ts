import { and, count, eq, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import type { SQL } from 'drizzle-orm';
import { auditEntries, users } from '@nebula-chat/db';
import { db } from '@server/db';
import type { AuditEntryInput, AuditFilters, AuditOrder } from '@server/modules/audit/audit.types';
import { directionOf, keysetAfter, slicePage } from '@server/utils/pagination';
import { inTimeRange } from '@server/utils/query/time';

const when = <T>(value: T | undefined, filter: (present: T) => SQL) =>
  value === undefined ? undefined : filter(value);

const filterConditions = (filters: AuditFilters) => [
  when(filters.actorType, (v) => eq(auditEntries.actorType, v)),
  when(filters.actorUserId, (v) => eq(auditEntries.actorUserId, v)),
  when(filters.action, (v) => eq(auditEntries.action, v)),
  when(filters.targetType, (v) => eq(auditEntries.targetType, v)),
  when(filters.targetId, (v) => eq(auditEntries.targetId, v)),
  inTimeRange(auditEntries.createdAt, filters.from, filters.to),
];

const actor = alias(users, 'actor');
const target = alias(users, 'target');

// `target_id` is free text: the guard keeps a non-UUID id from failing the cast, and leaves the users pkey usable.
const targetUserId = sql`case when ${auditEntries.targetId} ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then ${auditEntries.targetId}::uuid end`;

// The Audit log is append-only (GLOSSARY.md): this repository has no update or delete.
export const auditRepository = {
  async insert(entry: AuditEntryInput) {
    await db.insert(auditEntries).values(entry);
  },
  async list(filters: AuditFilters, limit: number, order: AuditOrder, cursor?: string) {
    const sortBy = directionOf(order);
    const cursorFilter = cursor
      ? keysetAfter(
          order,
          [auditEntries.createdAt, auditEntries.id],
          sql`select ${auditEntries.createdAt}, ${auditEntries.id} from ${auditEntries} where ${auditEntries.id} = ${cursor}`,
        )
      : undefined;

    const [rows, [totalRow]] = await Promise.all([
      db
        .select({
          entry: auditEntries,
          actorName: actor.name,
          targetLabel: target.email,
        })
        .from(auditEntries)
        .leftJoin(actor, eq(actor.id, auditEntries.actorUserId))
        .leftJoin(
          target,
          and(eq(auditEntries.targetType, 'user'), sql`${target.id} = ${targetUserId}`),
        )
        .where(and(...filterConditions(filters), cursorFilter))
        .orderBy(sortBy(auditEntries.createdAt), sortBy(auditEntries.id))
        .limit(limit + 1),
      db
        .select({ total: count() })
        .from(auditEntries)
        .where(and(...filterConditions(filters))),
    ]);

    const { items, nextCursor, hasMore } = slicePage(
      rows.map(({ entry, actorName, targetLabel }) => ({
        ...entry,
        actorName: entry.actorType === 'admin' ? actorName : null,
        targetLabel,
      })),
      limit,
    );

    return { entries: items, nextCursor, hasMore, total: totalRow?.total ?? 0 };
  },
};
