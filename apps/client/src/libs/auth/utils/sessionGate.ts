let ensure: () => Promise<unknown> = () => Promise.resolve();

/** From now on every API request waits for `ensureSession` first, so none goes out as nobody. */
export const holdRequestsUntil = (ensureSession: () => Promise<unknown>) => {
  ensure = ensureSession;
};

/** Resolves once an auth session exists, and rejects when none can be had. */
export const sessionReady = () => ensure();
