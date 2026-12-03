/**
 * Marks the failure a call raises itself, so its caller can tell it from plumbing around the call
 * (a Step that could not be recorded): only the call's own failure is the caller's to work around.
 */
export const trackOwnFailure = () => {
  let failure: unknown;
  return {
    run: async <T>(call: () => Promise<T>): Promise<T> => {
      try {
        return await call();
      } catch (err) {
        failure = err;
        throw err;
      }
    },
    owns: (err: unknown): boolean => err === failure,
  };
};
