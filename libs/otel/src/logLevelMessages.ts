import { z } from 'zod';
import { LOG_COMPONENTS } from './attributes';
import { LOG_LEVELS } from './logLevels';

/** The longest a runtime level change may hold: a forgotten `trace` costs log volume. */
export const MAX_LOG_LEVEL_TTL_SECONDS = 4 * 60 * 60;

/** A level change as it travels over pub/sub. */
export const logLevelChangeMessageSchema = z.object({
  // exactOptional: absent, never `undefined`, as `LogLevelChange.component` expects.
  component: z.enum(LOG_COMPONENTS).exactOptional(),
  level: z.enum(LOG_LEVELS),
  ttlSeconds: z.int().min(1).max(MAX_LOG_LEVEL_TTL_SECONDS),
  operator: z.string().refine((value) => value.trim() !== ''),
});

const logLevelStateMessageSchema = z.object({
  target: z.enum(['root', ...LOG_COMPONENTS]),
  level: z.enum([...LOG_LEVELS, 'silent']),
  expiresAt: z.string().nullable(),
  operator: z.string().nullable(),
});

/** One instance's answer to a report request, as it travels over pub/sub. */
export const logLevelReportMessageSchema = z.object({
  instance: z.string(),
  levels: z.array(logLevelStateMessageSchema),
});

/** The request half of a report round trip: where to send the answer. */
export const logLevelReportRequestSchema = z.object({ replyTo: z.string() });

/** The parsed message, or `undefined` for anything that is not valid JSON of that shape. */
export const parseMessage = <S extends z.ZodType>(
  schema: S,
  message: string,
): z.infer<S> | undefined => {
  try {
    const parsed = schema.safeParse(JSON.parse(message));
    return parsed.success ? parsed.data : undefined;
  } catch {
    return undefined;
  }
};
