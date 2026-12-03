import type { Connect, LazyConnection } from './types';

/**
 * Returns a `connect` that opens the connection if it never connected and resolves once ready; with no offline queue, primitives that must not fail open await it.
 * Concurrent callers share one attempt.
 */
export const createConnector = (connection: LazyConnection): Connect => {
  let connecting: Promise<void> | undefined;

  return async () => {
    if (connection.status === 'wait') {
      connecting ??= connection.connect().finally(() => {
        connecting = undefined;
      });
    }
    await connecting;
  };
};

/** Runs `command` once the connection is open: the main connection rejects a command sent before its first connect is ready. */
export const afterConnect =
  (connect: Connect) =>
  async <T>(command: () => Promise<T>): Promise<T> => {
    await connect();
    return command();
  };
