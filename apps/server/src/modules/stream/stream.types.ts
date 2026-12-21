import type { EventLogger } from '@nebula-chat/otel';

/** What the relay logs through (`req.log`); structural, and `child` binds its component. */
export type StreamLogger = EventLogger & {
  child: (bindings: Record<string, unknown>, options?: { level: string }) => StreamLogger;
};
