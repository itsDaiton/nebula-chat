import { z } from 'zod';

const sessionChangedEventSchema = z.object({
  type: z.literal('session.changed'),
  sessionId: z.uuid(),
});

// A reply of the Session started or ended.
const replyChangedEventSchema = z.object({
  type: z.literal('reply.changed'),
  sessionId: z.uuid(),
});

// No id: a User has few Own keys, so the tab refetches them all.
const ownKeyChangedEventSchema = z.object({ type: z.literal('ownKey.changed') });

// One Live channel message (ADR-0040). It names the entity that changed, never the action or its state: the tab refetches.
const liveEventSchema = z.discriminatedUnion('type', [
  sessionChangedEventSchema,
  replyChangedEventSchema,
  ownKeyChangedEventSchema,
]);

export type LiveEvent = z.infer<typeof liveEventSchema>;

/** The server's close code for a socket at its maximum lifetime: the tab reconnects at once, which re-checks auth. */
export const LIVE_CLOSE_MAX_LIFETIME = 4000;

/** The server's close code once a User's auth sessions are revoked: the tab never reconnects. */
export const LIVE_CLOSE_REVOKED = 4401;

/** The server's close code for a User's oldest socket over the cap: the tab waits until it is next visible, or evicted tabs would evict each other in a loop. */
export const LIVE_CLOSE_OVER_CAP = 4008;

/** The string sent to the browser. */
export const serializeLiveEvent = (event: LiveEvent): string =>
  JSON.stringify(liveEventSchema.parse(event));

/** The event a message holds, or `null` when it is not valid JSON or not an event. */
export const parseLiveEvent = (raw: string): LiveEvent | null => {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  const result = liveEventSchema.safeParse(value);
  return result.success ? result.data : null;
};
