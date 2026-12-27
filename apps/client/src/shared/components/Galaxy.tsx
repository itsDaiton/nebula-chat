import { StarPaths } from '@/shared/components/StarPaths';
import type { GalaxyProps } from '@/shared/types/types';
import { cn } from '@/shared/utils/cn';
import { createGalaxyStars, GALAXY_VIEW_BOX } from '@/shared/utils/galaxyStars';

const stars = createGalaxyStars();

/** Still decoration above a message in a flex column: it takes only the height the text leaves, down to none. */
export const Galaxy = ({ className }: GalaxyProps) => (
  <svg
    aria-hidden="true"
    viewBox={GALAXY_VIEW_BOX}
    preserveAspectRatio="xMidYMax meet"
    className={cn(
      'pointer-events-none max-h-[450px] min-h-0 w-full grow basis-0 max-sm:-ml-[35%] max-sm:max-h-[378px] max-sm:w-[170%]',
      className,
    )}
  >
    <StarPaths stars={stars} />
  </svg>
);
