// What a Run's Steps have used so far, failed ones too: the Run budget is checked against it.
export type TokenTally = {
  add: (tokens: number) => void;
  /** A resumed Run starts from what its completed Steps used. */
  seed: (tokens: number) => void;
  used: () => number;
};

export const createTokenTally = (): TokenTally => {
  let total = 0;
  return {
    add: (tokens) => {
      total += tokens;
    },
    seed: (tokens) => {
      total = tokens;
    },
    used: () => total,
  };
};
