import { z } from 'zod';
import {
  LOG_COMPONENTS,
  LOG_LEVEL_REPORT_TIMEOUT_MS,
  LOG_LEVEL_SERVICES,
  LOG_LEVELS,
  MAX_LOG_LEVEL_TTL_SECONDS,
} from '@nebula-chat/otel';
import { isoDateTimeSchema } from '@server/utils/isoDateTimeSchema';

/** How long a report read waits for an instance, in seconds, as the route descriptions say it. */
export const REPORT_TIMEOUT_SECONDS = LOG_LEVEL_REPORT_TIMEOUT_MS / 1000;

/** The part of a log-level report's description the Admin and Operator routes share. */
export const REPORT_SCOPE_DESCRIPTION = `from every running instance of the service (the server unless \`service\` says the worker). An instance that does not answer within ${REPORT_TIMEOUT_SECONDS} seconds is left out, so \`receivers\` exceeds the number of reports.`;

/** Long enough to catch a problem in the act, short enough that a forgotten `trace` is cheap. */
const DEFAULT_TTL_SECONDS = 15 * 60;

/** The services whose log level an Admin can read or change; the Audit log records the same set. */
export const logLevelServiceSchema = z.enum(
  Object.keys(LOG_LEVEL_SERVICES) as [keyof typeof LOG_LEVEL_SERVICES],
);

/** The root level, or the `nebula.component` a level applies to. */
export const logTargetSchema = z.enum(['root', ...LOG_COMPONENTS]);

export const logLevelServiceQuerySchema = z.object({
  service: logLevelServiceSchema
    .default('server')
    .describe('Which service to read: the server (default) or the worker'),
});

export const changeLogLevelSchema = z.object({
  // exactOptional: absent, never `undefined`, as `LogLevelChange.component` expects.
  component: z
    .enum(LOG_COMPONENTS)
    .exactOptional()
    .describe('The `nebula.component` to change; omit it to change the root level'),
  level: z.enum(LOG_LEVELS),
  service: logLevelServiceSchema
    .default('server')
    .describe('Which service to change: the server (default) or the worker'),
  ttlSeconds: z
    .int()
    .min(1)
    .max(MAX_LOG_LEVEL_TTL_SECONDS)
    .default(DEFAULT_TTL_SECONDS)
    .describe('How long the change holds before the boot-time level returns'),
  operator: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .describe('Who is asking, recorded on the lines that log the change'),
});

export const logLevelChangeResponseSchema = z
  .object({
    receivers: z.int().describe('How many instances of the service received the change'),
    expiresAt: isoDateTimeSchema.describe('When the change reverts'),
  })
  .meta({ id: 'LogLevelChange' });

const logLevelStateSchema = z
  .object({
    target: logTargetSchema.describe(
      'The root level, or the `nebula.component` this level applies to',
    ),
    level: z.enum([...LOG_LEVELS, 'silent']),
    expiresAt: z.iso
      .datetime()
      .nullable()
      .describe('When the runtime change reverts; `null` at the boot-time level'),
    operator: z
      .string()
      .nullable()
      .describe('Who asked for the runtime change; `null` at the boot-time level'),
  })
  .meta({ id: 'LogLevelState' });

const logLevelReportSchema = z
  .object({
    instance: z.string().describe('The instance, as its hostname and process id'),
    levels: z
      .array(logLevelStateSchema)
      .max(LOG_COMPONENTS.length + 1)
      .describe('The root level, then every component'),
  })
  .meta({ id: 'LogLevelReport' });

export const logLevelReportsResponseSchema = z
  .object({
    receivers: z
      .int()
      .describe(
        'How many instances of the service received the request; more than reports means some did not answer in time',
      ),
    // A bound for the spec (checkov CKV_OPENAPI_21), far above any instance count we run.
    reports: z
      .array(logLevelReportSchema)
      .max(100)
      .describe('One per instance that answered, by instance'),
  })
  .meta({ id: 'LogLevelReports' });
