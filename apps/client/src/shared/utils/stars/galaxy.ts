import type { Star, StarGroup, StarTone } from '@/shared/types/types';
import { groupStars, seededRandom } from '@/shared/utils/stars/field';

const STARS = 1500;
const ARMS = 4;
const SEED = 11;
const TILT = (-14 * Math.PI) / 180;
// Stars dim to `DIMMED` between these heights, so the text over the lower half stays easy to read.
const FADE_FROM = 0;
const FADE_TO = 90;
const DIMMED = 0.4;

// The core sits above the middle, where the greeting leaves room for it.
export const GALAXY_VIEW_BOX = '-470 -225 940 570';

const toneOf = (random: () => number): StarTone => {
  if (random() > 0.88) return 'rose';
  return random() > 0.6 ? 'teal' : 'plain';
};

/** A four-armed spiral of fixed stars. */
export const createGalaxyStars = (): StarGroup[] => {
  const random = seededRandom(SEED);
  const stars: Star[] = [];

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
    const fade = Math.min(1, Math.max(DIMMED, (FADE_TO - y) / (FADE_TO - FADE_FROM)));
    stars.push({ x, y, radius, tone, opacity: brightness * fade });
  }

  return groupStars(stars);
};
