import { componentLogger, logEvent, withJobSpan } from '@nebula-chat/otel';
import type { LogAttributes, Logger } from '@nebula-chat/otel';
import type { z } from 'zod';
import type { QueuedJob } from '@worker/jobs/queuedJob';

type Component = Parameters<typeof componentLogger>[1];

type JobSpec<Schema extends z.ZodType, Deps extends { logger: Logger }> = {
  queue: string;
  /** Names the job in its `job.payload.rejected` line. */
  label: string;
  schema: Schema;
  /** What the job's own lines carry beyond `nebula.job.id`: the IDs in its payload. */
  attributes?: (payload: z.output<Schema>) => LogAttributes;
  /** The trace context the server put in the payload, which the job's span continues. */
  carrier?: (payload: z.output<Schema>) => {
    traceparent?: string | undefined;
    tracestate?: string | undefined;
  };
  /** The component a rejection is logged under; a job outside chat logs under none. */
  component?: Component;
  run: (
    payload: z.output<Schema>,
    context: { deps: Deps; logger: Logger; job: QueuedJob },
  ) => Promise<void>;
};

/**
 * One BullMQ processor: the payload is validated against its contract, a payload that breaks it is logged and
 * dropped (it has no stream to tell), and the rest runs in a consumer span with a logger bound to the job's IDs.
 */
export const defineProcessor =
  <Schema extends z.ZodType, Deps extends { logger: Logger }>(spec: JobSpec<Schema, Deps>) =>
  (deps: Deps) =>
  async (job: QueuedJob): Promise<void> => {
    const parsed = spec.schema.safeParse(job.data);
    if (!parsed.success) {
      logEvent(
        spec.component ? componentLogger(deps.logger, spec.component) : deps.logger,
        'error',
        'job.payload.rejected',
        { 'nebula.job.id': job.id, 'error.type': 'Validation', err: parsed.error },
        `${spec.label} job dropped: its payload breaks the contract`,
      );
      return;
    }
    const payload: z.output<Schema> = parsed.data;
    const logger = deps.logger.child({ ...spec.attributes?.(payload), 'nebula.job.id': job.id });
    await withJobSpan(spec.queue, spec.carrier?.(payload), () =>
      spec.run(payload, { deps, logger, job }),
    );
  };
