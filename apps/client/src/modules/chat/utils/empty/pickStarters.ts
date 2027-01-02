/** `count` distinct items from `pool` in random order (partial Fisher-Yates); `random` is injectable for tests. */
export const pickStarters = <T>(pool: readonly T[], count = 4, random = Math.random): T[] => {
  const items = [...pool];
  const picked = Math.min(count, items.length);
  for (let i = 0; i < picked; i += 1) {
    const j = i + Math.floor(random() * (items.length - i));
    // Swaps the items at `i` and `j`.
    items.splice(i, 1, ...items.splice(j, 1, ...items.slice(i, i + 1)));
  }
  return items.slice(0, picked);
};
