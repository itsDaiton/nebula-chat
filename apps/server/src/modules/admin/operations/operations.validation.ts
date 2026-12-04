import { z } from 'zod';
import {
  FAILED_REASON_MAX_LENGTH,
  LATEST_FAILED_JOBS,
} from '@server/modules/admin/operations/operations.limits';
import { REPORT_TIMEOUT_SECONDS } from '@server/modules/logLevel/logLevel.validation';
import { PRODUCED_QUEUES } from '@server/queue/producedQueues';
import { isoDateTimeSchema } from '@server/utils/isoDateTimeSchema';

const queueNameSchema = z.enum(PRODUCED_QUEUES).meta({ id: 'OperationsQueueName' });

export const operationsResponseSchema = z
  .object({
    worker: z
      .object({
        status: z
          .enum(['answering', 'not_answering'])
          .describe('`not_answering` when no instance answered: asleep or down'),
        instances: z
          .int()
          .describe(
            `How many worker instances answered within ${REPORT_TIMEOUT_SECONDS} seconds; asking wakes none`,
          ),
      })
      .meta({ id: 'OperationsWorker' }),
    queues: z
      .array(
        z
          .object({
            name: queueNameSchema,
            waiting: z.int(),
            active: z.int(),
            delayed: z.int(),
            failed: z.int().describe('Failed jobs Redis still keeps (at most 1000 per queue)'),
          })
          .meta({ id: 'OperationsQueue' }),
      )
      .max(PRODUCED_QUEUES.length)
      .describe('Counts as Redis holds them now, one per queue the server enqueues to'),
    failedJobs: z
      .array(
        z
          .object({
            id: z.string().max(200),
            queue: queueNameSchema,
            failedAt: isoDateTimeSchema,
            attemptsMade: z.int(),
            error: z
              .string()
              .max(FAILED_REASON_MAX_LENGTH)
              .describe(`The job's failure reason, cut at ${FAILED_REASON_MAX_LENGTH} characters`),
            runId: z.uuid().nullable().describe('The Run the job was for; `null` for other jobs'),
          })
          .meta({ id: 'OperationsFailedJob' }),
      )
      .max(LATEST_FAILED_JOBS)
      .describe('The latest failed jobs across the queues, newest first'),
  })
  .meta({ id: 'Operations' });
