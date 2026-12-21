import { z } from 'zod';
import {
  RUN_STATUSES,
  STEP_STATUSES,
  briefSchema,
  stepPayloadSchemas,
} from '@nebula-chat/contracts';
import { errorEnvelopeSchema } from '@nebula-chat/errors';
import { isoDateTimeSchema } from '@server/utils/isoDateTimeSchema';
import { idParams } from '@server/utils/query/idParams';

export const runIdParamsSchema = idParams('runId');

const briefSchemaWithId = briefSchema.meta({ id: 'Brief' });

const stepBaseShape = {
  id: z.uuid(),
  turn: z.number().int().describe('The Orchestrator turn the Step belongs to; 0 outside the loop'),
  name: z.string().describe('The Agent, or the tool'),
  parentStepId: z
    .uuid()
    .nullable()
    .describe('The turn’s Orchestrator Step for a delegate; the delegate for a tool call'),
  attempt: z.number().int().describe('1 the first time; higher when the Step re-ran on resume'),
  tokens: z.number().int().nullable().describe('Tokens the Step used; null for a tool call'),
  status: z.enum(STEP_STATUSES).meta({ id: 'StepStatus' }),
  error: errorEnvelopeSchema.nullable().describe('Why a failed Step failed'),
  startedAt: isoDateTimeSchema,
  finishedAt: isoDateTimeSchema.nullable(),
};

export const stepSchema = z
  .discriminatedUnion('phase', [
    z.object({ ...stepBaseShape, phase: z.literal('intake'), ...stepPayloadSchemas.intake }),
    z.object({
      ...stepBaseShape,
      phase: z.literal('orchestrator'),
      ...stepPayloadSchemas.orchestrator,
    }),
    z.object({ ...stepBaseShape, phase: z.literal('delegate'), ...stepPayloadSchemas.delegate }),
    z.object({ ...stepBaseShape, phase: z.literal('tool'), ...stepPayloadSchemas.tool }),
    z.object({ ...stepBaseShape, phase: z.literal('output'), ...stepPayloadSchemas.output }),
  ])
  .meta({ id: 'Step' });

export const runResponseSchema = z
  .object({
    id: z.uuid(),
    sessionId: z.uuid(),
    status: z.enum(RUN_STATUSES),
    brief: briefSchemaWithId
      .nullable()
      .describe('The Intake Agents’ outputs keyed by Agent; null until Intake ends'),
    tokensUsed: z.number().int(),
    tokenBudget: z.number().int().nullable().describe('The Run budget; null until the Run starts'),
    createdAt: isoDateTimeSchema,
    startedAt: isoDateTimeSchema.nullable(),
    finishedAt: isoDateTimeSchema.nullable(),
    steps: z.array(stepSchema).max(1000).describe('In execution order'),
  })
  .meta({ id: 'Run' });
