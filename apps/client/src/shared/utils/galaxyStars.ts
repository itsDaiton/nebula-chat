import type { StarGroup, StarTone } from '@/shared/types/types';

const STARS = 1500;
const ARMS = 4;
const SEED = 11;
const TILT = (-14 * Math.PI) / 180;
// Stars fade out between these heights, so none sits against the text below the galaxy.
const FADE_FROM = 65;
const FADE_TO = 205;

export const GALAXY_VIEW_BOX = '-520 -270 1040 486';

const seededRandom = (seed: number) => {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
};

const toneOf = (random: () => number): StarTone => {
  if (random() > 0.88) return 'rose';
  return random() > 0.6 ? 'teal' : 'plain';
};

const round = (value: number) => Math.round(value * 100) / 100;

const dot = (x: number, y: number, radius: number) => {
  const r = round(radius);
  const d = round(radius * 2);
  return `M${round(x - radius)} ${round(y)}a${r} ${r} 0 1 0 ${d} 0a${r} ${r} 0 1 0 -${d} 0`;
};

/** A four-armed spiral of fixed stars, joined into one path per tone and opacity step so the page holds few nodes. */
export const createGalaxyStars = (): StarGroup[] => {
  const random = seededRandom(SEED);
  const groups = new Map<string, StarGroup>();

  for (let star = 0; star < STARS; star++) {
    const reach = random() ** 0.75;
    const arm = Math.floor(random() * ARMS) * ((2 * Math.PI) / ARMS);
    const angle = arm + reach * 4.4 + (random() - 0.5) * (0.75 - reach * 0.35);
    const distance = 24 + reach * 480;
    const flatX = Math.cos(angle) * distance;
    const flatY = Math.sin(angle) * distance * 0.5;
    const radius = 0.5 + random() * random() * 2.1;
    const brightness = (1 - reach * 0.75) * (0.35 + random() * 0.65);
    const tone = toneOf(random);

    const x = flatX * Math.cos(TILT) - flatY * Math.sin(TILT);
    const y = flatX * Math.sin(TILT) + flatY * Math.cos(TILT);
    const fade = Math.min(1, Math.max(0, (FADE_TO - y) / (FADE_TO - FADE_FROM)));
    const opacity = Math.round(brightness * fade * 10) / 10;
    if (opacity === 0) continue;

    const key = `${tone}-${opacity}`;
    const group = groups.get(key) ?? { key, tone, opacity, path: '' };
    groups.set(key, { ...group, path: group.path + dot(x, y, radius) });
  }

  return [...groups.values()];
};
