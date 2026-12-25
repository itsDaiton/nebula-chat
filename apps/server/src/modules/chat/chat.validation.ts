import { z } from 'zod';
import { modelIdSchema, parametersSchema } from '@nebula-chat/contracts';
import { isoDateTimeSchema } from '@server/utils/isoDateTimeSchema';
import { idParams } from '@server/utils/query/idParams';

export const sendMessageParamsSchema = idParams('sessionId');

export const sendMessageSchema = z.object({
  content: z.string().min(1),
  model: modelIdSchema
    .optional()
    .describe("Binds the Session to this Model before replying; omitted keeps the Session's Model"),
  parameters: parametersSchema
    .default({})
    .describe(
      "The Session's Parameters from this Message on, in place of those it holds; one left out takes the Model's default. One the Model does not take is refused. A Run ignores them",
    ),
  regenerateMessageId: z
    .uuid()
    .optional()
    .describe(
      "The Session's latest user Message, to answer again: its old reply is deleted, no Message is stored and the response cache is skipped. When the id or the `content` is not that Message's, a new Message is stored instead",
    ),
});

export const sentMessageSchema = z
  .object({
    messageId: z.uuid().describe('The persisted user Message'),
    streamId: z.uuid().describe('The reply stream to read from `GET /api/streams/{streamId}`'),
    runId: z.uuid().optional().describe('The Run producing the reply; only in `run` mode'),
  })
  .meta({ id: 'SentMessage' });

const cappedSpendAllowanceSchema = z
  .object({
    capped: z.literal(true),
    limit: z.number().nonnegative().describe('The monthly budget in USD'),
    used: z
      .number()
      .nonnegative()
      .describe("The estimated cost of the caller's calls this UTC month"),
    remaining: z.number().nonnegative().describe('USD left this month, clamped at 0'),
    resetsAt: isoDateTimeSchema.describe('The first instant of the next UTC month'),
  })
  .meta({ id: 'CappedSpendAllowance' });

const uncappedSpendAllowanceSchema = z
  .object({ capped: z.literal(false) })
  .meta({ id: 'UncappedSpendAllowance' });

export const spendAllowanceSchema = z
  .discriminatedUnion('capped', [cappedSpendAllowanceSchema, uncappedSpendAllowanceSchema])
  .meta({ id: 'SpendAllowance' });

const meteredMessageAllowanceSchema = z
  .object({
    metered: z.literal(true),
    limit: z.number().int().nonnegative().describe('The configured message allowance'),
    used: z
      .number()
      .int()
      .nonnegative()
      .describe("The caller's user Messages, plus each time one was answered again"),
    remaining: z
      .number()
      .int()
      .nonnegative()
      .describe('Messages left before the allowance is spent, clamped at 0'),
  })
  .meta({ id: 'MeteredMessageAllowance' });

const unmeteredMessageAllowanceSchema = z
  .object({ metered: z.literal(false) })
  .meta({ id: 'UnmeteredMessageAllowance' });

export const messageAllowanceSchema = z
  .discriminatedUnion('metered', [meteredMessageAllowanceSchema, unmeteredMessageAllowanceSchema])
  .meta({ id: 'MessageAllowance' });
