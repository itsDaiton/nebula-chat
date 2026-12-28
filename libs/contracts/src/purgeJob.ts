import { z } from 'zod';

/** The BullMQ queue the worker adds the daily Purge to and consumes (ADR-0031). */
export const PURGE_QUEUE = 'purge';

/** The BullMQ job scheduler the Purge used to run on; the worker removes the one an earlier release left in Redis. */
export const PURGE_SCHEDULER_ID = 'daily-purge';

/** One job per UTC day, so every worker instance and restart adds the same one. */
export const purgeJobId = (due: Date): string => `purge-${due.toISOString().slice(0, 10)}`;

/** The Purge reads everything it needs from Postgres, so the payload is empty. */
export const purgeJobSchema = z.object({});
