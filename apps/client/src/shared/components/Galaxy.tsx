import type { GalaxyProps } from '@/shared/types/types';
import { cn } from '@/shared/utils/cn';
import { createGalaxyStars, GALAXY_VIEW_BOX } from '@/shared/utils/galaxyStars';

const stars = createGalaxyStars();

const toneClass = { plain: 'fill-foreground', teal: 'fill-star', rose: 'fill-rose' };

/** Still decoration above a message in a flex column: it gives up its height, down to none, before the text does. */
export const Galaxy = ({ className }: GalaxyProps) => (
  <svg
    aria-hidden="true"
    viewBox={GALAXY_VIEW_BOX}
    preserveAspectRatio="xMidYMax meet"
    className={cn(
      'pointer-events-none min-h-0 w-full shrink basis-[450px] max-sm:-ml-[35%] max-sm:w-[170%] max-sm:basis-[378px]',
      className,
    )}
  >
    {stars.map(({ key, tone, opacity, path }) => (
      <path key={key} d={path} opacity={opacity} className={toneClass[tone]} />
    ))}
  </svg>
);
