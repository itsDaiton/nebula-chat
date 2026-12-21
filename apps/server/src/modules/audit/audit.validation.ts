import { z } from 'zod';
import { AUDIT_ACTIONS, AUDIT_ACTOR_TYPES } from '@nebula-chat/db';
import type { AuditAction } from '@nebula-chat/db';
import { LOG_LEVELS } from '@nebula-chat/otel';
import {
  logLevelServiceSchema,
  logTargetSchema,
} from '@server/modules/logLevel/logLevel.validation';
import { isoDateTimeSchema } from '@server/utils/isoDateTimeSchema';
import { pageSchema } from '@server/utils/pagination';
import { cursorQuery, limitQuery } from '@server/utils/query/limit';
import { orderQuery } from '@server/utils/query/order';
import { isoTimeQuery } from '@server/utils/query/time';

export const listAuditQuerySchema = z.object({
  actorType: z.enum(AUDIT_ACTOR_TYPES).optional().describe('Only entries by this kind of actor'),
  actorUserId: z.uuid().optional().describe('Only entries by this Admin'),
  action: z.enum(AUDIT_ACTIONS).optional(),
  targetType: z
    .string()
    .min(1)
    .max(50)
    .optional()
    .describe('Only entries about this kind of record, e.g. `user`'),
  targetId: z.string().min(1).max(100).optional().describe('Only entries about this record'),
  from: isoTimeQuery.optional().describe('Only entries at or after this time'),
  to: isoTimeQuery.optional().describe('Only entries before this time'),
  limit: limitQuery('entries'),
  cursor: cursorQuery(),
  order: orderQuery('Sort by time: `desc` newest first (default) or `asc` oldest first'),
});

const roleChange = { role: z.object({ from: z.string(), to: z.string() }) };

// Ids and changed fields only, never Message content: the one place a key is allowed on an entry.
const detailShapes = {
  'admin.granted': roleChange,
  'user.role_changed': roleChange,
  'user.banned': {
    reason: z.string().nullable(),
    note: z.string().nullable(),
    expiresAt: z.string().nullable(),
  },
  'user.unbanned': { reason: z.string().nullable() },
  'user.restored': { pendingDeletionAt: z.string() },
  'session.read': { userId: z.string() },
  'run.read': { userId: z.string(), sessionId: z.string() },
  'users.purged': { pendingUsers: z.int(), guests: z.int(), failed: z.int() },
  'log_level.changed': {
    service: logLevelServiceSchema,
    target: logTargetSchema,
    level: z.enum(LOG_LEVELS),
    ttlSeconds: z.int(),
  },
} satisfies Record<AuditAction, z.ZodRawShape>;

type DetailShapes = typeof detailShapes;

/** What a write carries: an action and exactly the detail keys that action allows. */
export type AuditEntryDetail = {
  [A in AuditAction]: {
    action: A;
    detail: z.input<z.ZodObject<DetailShapes[A], z.core.$strict>>;
  };
}[AuditAction];

const actionShapes = Object.entries(detailShapes) as [AuditAction, z.ZodRawShape][];

const unionOf = <V extends z.ZodObject>(
  variant: (action: AuditAction, shape: z.ZodRawShape) => V,
) =>
  z.discriminatedUnion(
    'action',
    actionShapes.map(([action, shape]) => variant(action, shape)) as [V, ...V[]],
  );

// Strict, so a key the action does not allow fails the write.
// eslint-disable-next-line no-restricted-syntax -- the mapped variants lose which detail goes with which action
export const auditEntryDetailSchema = unionOf((action, shape) =>
  z.object({ action: z.literal(action), detail: z.strictObject(shape) }),
) as unknown as z.ZodType<AuditEntryDetail>;

const auditEntryBaseShape = {
  id: z.uuid(),
  actorType: z.enum(AUDIT_ACTOR_TYPES),
  actorUserId: z
    .uuid()
    .nullable()
    .describe('The Admin who acted; `null` for the Operator or the system'),
  actorName: z
    .string()
    .nullable()
    .describe("The acting Admin's name; `null` for the Operator, the system or a purged Admin"),
  targetType: z.string(),
  targetId: z.string(),
  targetLabel: z
    .string()
    .nullable()
    .describe("The User's email when the target is a User that still exists; otherwise `null`"),
  createdAt: isoDateTimeSchema,
};

const readVariant = (action: AuditAction, shape: z.ZodRawShape) =>
  z.object({
    ...auditEntryBaseShape,
    action: z.literal(action),
    detail: z.object(shape).describe('Ids and changed fields; never Message content'),
  });

// A row carrying a key its action does not allow is stripped of it on the way out.
const auditEntrySchema = unionOf(readVariant).meta({ id: 'AuditEntry' });

export const auditPageSchema = pageSchema('AuditPage', 'entries', auditEntrySchema, {
  itemsDescription: 'In the requested `order`',
  extra: {
    total: z.int().min(0).describe('Entries matching the filters, ignoring `cursor` and `limit`'),
  },
});
