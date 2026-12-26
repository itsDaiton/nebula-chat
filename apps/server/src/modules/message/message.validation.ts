import { z } from 'zod';
import { paginationConfig } from '@server/config/pagination.config';
import { isoDateTimeSchema } from '@server/utils/isoDateTimeSchema';
import { idParams } from '@server/utils/query/idParams';

export const messageIdParamsSchema = idParams('messageId');

export const listMessagesQuerySchema = z.object({
  sessionId: z.uuid().optional().describe('Only list the messages of this session, oldest first'),
});

export const messageResponseSchema = z
  .object({
    id: z.uuid(),
    sessionId: z.uuid(),
    content: z.string(),
    role: z.string(),
    tokenCount: z.number().int().nullable(),
    cached: z.boolean(),
    model: z
      .string()
      .nullable()
      .describe('The Model that wrote a Direct reply; null for a Run answer'),
    estimatedCostUsd: z
      .number()
      .nullable()
      .describe('Estimated cost in USD; for a Run answer, the sum of the Run’s Model calls'),
    runId: z.uuid().nullable().describe('The Run that produced this Message'),
    contextTokens: z.number().int().nullable().describe('Input tokens of a Direct reply’s request'),
    contextMessages: z
      .number()
      .int()
      .nullable()
      .describe('History Messages sent with a Direct reply'),
    unansweredRunId: z
      .uuid()
      .nullable()
      .describe('The Run of a user Message that ended without writing an answer'),
    createdAt: isoDateTimeSchema,
  })
  .meta({ id: 'Message' });

export const messagesArraySchema = z.array(messageResponseSchema).max(paginationConfig.maxMessages);
