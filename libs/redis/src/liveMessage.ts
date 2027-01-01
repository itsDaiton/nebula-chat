/** What travels on a User's Live channel: `event` is a payload string a browser gets as it is; `revoked` stays on the instances, which close the User's sockets. */
export type LiveMessage = { kind: 'event'; event: string } | { kind: 'revoked' };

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
  if (kind === 'revoked') return { kind };
  return kind === 'event' && typeof event === 'string' ? { kind, event } : null;
};
