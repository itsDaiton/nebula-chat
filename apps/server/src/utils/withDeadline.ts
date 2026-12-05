/** Rejects when `read` has not settled within `ms`: the read itself is not cancelled, only no longer awaited. */
export const withDeadline = <T>(read: Promise<T>, ms: number, message: string): Promise<T> =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(message)), ms);
    void read.then(resolve, reject).finally(() => clearTimeout(timer));
  });
