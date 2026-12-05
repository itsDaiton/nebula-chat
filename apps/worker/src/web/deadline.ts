// The deadline joined to a parent signal; the caller keeps the deadline to tell its own timeout from a stop.
export const withTimeoutSignal = (
  timeoutMs: number,
  parent: AbortSignal | undefined,
): { signal: AbortSignal; deadline: AbortSignal } => {
  const deadline = AbortSignal.timeout(timeoutMs);
  return { deadline, signal: parent ? AbortSignal.any([parent, deadline]) : deadline };
};
