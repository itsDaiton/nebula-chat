const MAX_DEPTH = 10;

/** The error and everything under it (`cause`, an AggregateError's members), outermost first; cycles and depth are cut off. */
export const causeChain = (error: unknown): Error[] => {
  const chain: Error[] = [];
  const seen = new Set<unknown>();
  const walk = (value: unknown, depth: number): void => {
    if (!(value instanceof Error) || seen.has(value) || depth > MAX_DEPTH) return;
    seen.add(value);
    chain.push(value);
    if (value instanceof AggregateError) {
      for (const member of value.errors) walk(member, depth + 1);
    }
    walk(value.cause, depth + 1);
  };
  walk(error, 0);
  return chain;
};
