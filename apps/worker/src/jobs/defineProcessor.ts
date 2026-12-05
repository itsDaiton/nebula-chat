import { componentLogger, logEvent, withJobSpan } from '@nebula-chat/otel';
import type { LogAttributes, Logger } from '@nebula-chat/otel';
import type { z } from 'zod';
import type { QueuedJob } from '@worker/jobs/queuedJob';

type Component = Parameters<typeof componentLogger>[1];

type JobSpec<Schema extends z.ZodType, Deps extends { logger: Logger }> = {
  queue: string;
  label: string;
  schema: Schema;
  attributes?: (payload: z.output<Schema>) => LogAttributes;
  carrier?: (payload: z.output<Schema>) => {
    traceparent?: string | undefined;
    tracestate?: string | undefined;
  };
  component?: Component;
  run: (
    payload: z.output<Schema>,
    context: { deps: Deps; logger: Logger; job: QueuedJob },
  ) => Promise<void>;
};

// A payload that breaks its contract is dropped (no stream to tell); the rest runs in a consumer span.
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
