import { z } from 'zod';
import { messagesArraySchema } from '@server/modules/message/message.validation';
import { isoDateTimeSchema } from '@server/utils/time/isoDate';
import { pageSchema } from '@server/utils/query/pagination';
import { booleanQuery } from '@server/utils/query/boolean';
import { idParams } from '@server/utils/query/idParams';
import { cursorQuery, limitQuery } from '@server/utils/query/limit';
import { orderQuery } from '@server/utils/query/order';
import { searchQuery } from '@server/utils/query/search';

export const listSessionsQuerySchema = z.object({
  search: searchQuery.optional().describe('Case-insensitive text to find in the title'),
  userId: z.uuid().optional().describe('Only Sessions this User owns'),
  model: z.string().trim().min(1).max(100).optional().describe('Only Sessions on this Model'),
  archived: booleanQuery()
    .optional()
    .describe(
      '`true` for archived Sessions only, `false` for the rest; without it both are listed',
    ),
  order: orderQuery('By last activity'),
  limit: limitQuery('Sessions'),
  cursor: cursorQuery(),
});

export const sessionIdParamsSchema = idParams('id', 'The Session id');

const adminSessionShape = {
  id: z.uuid(),
  title: z.string(),
  model: z.string(),
  archived: z.boolean().describe('Whether the owner has archived the Session'),
  messageCount: z.number().int(),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
};

const adminSessionSummarySchema = z.object(adminSessionShape).meta({ id: 'AdminSessionSummary' });

export const adminSessionPageSchema = pageSchema(
  'AdminSessionPage',
  'sessions',
  adminSessionSummarySchema,
);

export const adminSessionDetailSchema = z
  .object({
    ...adminSessionShape,
    userId: z.uuid().describe('The owner'),
    messages: messagesArraySchema.describe('Oldest first'),
  })
  .meta({ id: 'AdminSessionDetail' });

export const adminSessionListPageSchema = pageSchema(
  'AdminSessionListPage',
  'sessions',
  z
    .object({
      ...adminSessionShape,
      owner: z.object({ id: z.uuid(), name: z.string() }),
    })
    .meta({ id: 'AdminSessionListItem' }),
);
