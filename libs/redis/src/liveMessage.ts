/**
 * What travels on a User's Live channel between server instances (ADR-0040). An `event` carries the string to forward
 * to the browser as it is: the lib knows payload strings, not `@nebula-chat/contracts` events.
 */
export type LiveMessage = { kind: 'event'; event: string };

export const serializeLiveMessage = (message: LiveMessage): string => JSON.stringify(message);

/** The message a payload holds, or `null` when it is not one, as from an instance running another version. */
export const parseLiveMessage = (raw: string): LiveMessage | null => {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof value !== 'object' || value === null) return null;
  const { kind, event } = value as { kind?: unknown; event?: unknown };
  return kind === 'event' && typeof event === 'string' ? { kind, event } : null;
};
