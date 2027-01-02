import { StarPaths } from '@/shared/components/brand/StarPaths';
import type { GalaxyProps } from '@/shared/types/types';
import { cn } from '@/shared/utils/cn';
import { createGalaxyStars, GALAXY_VIEW_BOX } from '@/shared/utils/stars/galaxy';

const stars = createGalaxyStars();

/** A still galaxy behind the surface's content; the surface needs `relative isolate` to stay above it. */
export const Galaxy = ({ className }: GalaxyProps) => (
  <svg
    aria-hidden="true"
    viewBox={GALAXY_VIEW_BOX}
    preserveAspectRatio="xMidYMid slice"
    // A phone is too narrow to fill: the whole spiral sits at the top instead, its core above the greeting.
    className={cn(
      'pointer-events-none absolute inset-0 -z-10 size-full max-sm:-top-8 max-sm:h-84 max-sm:overflow-visible',
      className,
    )}
  >
    <StarPaths stars={stars} />
  </svg>
);
