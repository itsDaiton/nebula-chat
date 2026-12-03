/** Marks the failure a call raises itself, so a caller can tell it from plumbing around the call (a Step that could not be recorded). */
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
