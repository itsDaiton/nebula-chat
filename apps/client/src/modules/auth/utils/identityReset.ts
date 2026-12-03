const resets = new Set<() => void>();

/** A per-user store registers how it forgets the previous identity, so auth never imports the store. */
export const onIdentityChange = (reset: () => void) => {
  resets.add(reset);
};

export const resetForIdentityChange = () => {
  resets.forEach((reset) => reset());
};
