import { StarPaths } from '@/shared/components/StarPaths';
import type { GalaxyProps } from '@/shared/types/types';
import { cn } from '@/shared/utils/cn';
import { createGalaxyStars, GALAXY_VIEW_BOX } from '@/shared/utils/galaxyStars';

const stars = createGalaxyStars();

/** A still galaxy filling the surface behind its content; the surface needs `relative isolate` to stay above it. */
export const Galaxy = ({ className }: GalaxyProps) => (
  <svg
    aria-hidden="true"
    viewBox={GALAXY_VIEW_BOX}
    preserveAspectRatio="xMidYMid slice"
    className={cn('pointer-events-none absolute inset-0 -z-10 size-full', className)}
  >
    <StarPaths stars={stars} />
  </svg>
);
