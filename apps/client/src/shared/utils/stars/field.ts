import type { Star, StarGroup } from '@/shared/types/types';

/** The same sequence for the same seed, so a field of stars never changes between visits. */
export const seededRandom = (seed: number) => {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
};

const round = (value: number) => Math.round(value * 100) / 100;

const dot = ({ x, y, radius }: Star) => {
  const r = round(radius);
  const d = round(radius * 2);
  return `M${round(x - radius)} ${round(y)}a${r} ${r} 0 1 0 ${d} 0a${r} ${r} 0 1 0 -${d} 0`;
};

/** Joins stars into one path per tone and opacity step, so the page holds few nodes. */
export const groupStars = (stars: Star[]): StarGroup[] => {
  const groups = new Map<string, StarGroup>();

  for (const star of stars) {
    const { tone } = star;
    const opacity = Math.round(star.opacity * 10) / 10;
    if (opacity === 0) continue;

    const key = `${tone}-${opacity}`;
    const group = groups.get(key) ?? { key, tone, opacity, path: '' };
    groups.set(key, { ...group, path: group.path + dot(star) });
  }

  return [...groups.values()];
};
