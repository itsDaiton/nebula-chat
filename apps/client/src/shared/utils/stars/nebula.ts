import type { Star, StarGroup, StarTone } from '@/shared/types/types';
import { groupStars, seededRandom } from '@/shared/utils/stars/field';

const STARS = 11000;
const SEED = 29;
const WIDTH = 1440;
const HEIGHT = 900;
const GRID = 64;

export const NEBULA_VIEW_BOX = `0 0 ${WIDTH} ${HEIGHT}`;

const wrap = (value: number) => ((value % GRID) + GRID) % GRID;
const smooth = (value: number) => value * value * (3 - 2 * value);
const mix = (from: number, to: number, share: number) => from * (1 - share) + to * share;

/** Smooth noise between 0 and 1: random values on a grid, blended, in three layers of finer detail. */
const createNoise = (random: () => number) => {
  const grid = Array.from({ length: GRID * GRID }, random);
  const at = (x: number, y: number) => grid[wrap(y) * GRID + wrap(x)] ?? 0;

  const layer = (x: number, y: number) => {
    const left = Math.floor(x);
    const top = Math.floor(y);
    const across = smooth(x - left);
    return mix(
      mix(at(left, top), at(left + 1, top), across),
      mix(at(left, top + 1), at(left + 1, top + 1), across),
      smooth(y - top),
    );
  };

  return (x: number, y: number) =>
    layer(x, y) * 0.52 + layer(x * 2.1 + 9, y * 2.1) * 0.28 + layer(x * 4.3, y * 4.3 + 5) * 0.2;
};

const toneOf = (hue: number, random: () => number): StarTone => {
  if (hue > 0.52) return random() > 0.35 ? 'teal' : 'plain';
  return hue < 0.46 && random() > 0.35 ? 'rose' : 'plain';
};

/** The chance of a star where the clouds are this dense; never quite none. */
const chanceAt = (density: number) => density ** 2.4 + 0.0025;

/** The galaxy's stars gathered into clouds along a diagonal band, thinned out where the logo sits. */
export const createNebulaStars = (): StarGroup[] => {
  const random = seededRandom(SEED);
  const noise = createNoise(random);
  const stars: Star[] = [];

  while (stars.length < STARS) {
    const x = random() * WIDTH;
    const y = random() * HEIGHT;
    const roll = random();
    const band = Math.exp(-(((y - 470 + (x - 720) * 0.45) / 250) ** 2));
    const clear = Math.min(1, Math.hypot((x - 720) / 210, (y - 200) / 60) ** 3);
    // Density never exceeds the band, so most misses skip the noise, the costly part.
    if (roll > chanceAt(band) * clear) continue;

    const warpedX = x + (noise(x / 260, y / 260) - 0.5) * 300;
    const warpedY = y + (noise(x / 260 + 20, y / 260) - 0.5) * 300;
    const cloud = noise(warpedX / 200 + 3, warpedY / 200 + 8);
    const density = Math.min(1, Math.max(0, cloud - 0.4) * 4.2) * band;
    if (roll > chanceAt(density) * clear) continue;

    const isBright = random() > 0.985;
    const radius = isBright ? 1.2 + random() * 0.9 : 0.35 + random() * 0.55;
    const opacity = isBright ? 0.9 : 0.15 + 0.6 * density * random() + 0.1 * random();
    stars.push({ x, y, radius, opacity, tone: toneOf(noise(x / 300 + 40, y / 300), random) });
  }

  return groupStars(stars);
};
