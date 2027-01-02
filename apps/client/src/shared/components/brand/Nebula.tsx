import { StarPaths } from '@/shared/components/brand/StarPaths';
import { createNebulaStars, NEBULA_VIEW_BOX } from '@/shared/utils/stars/nebula';

const stars = createNebulaStars();

/** Still clouds of stars filling the window behind a page; the page needs `isolate` to stay above them. */
export const Nebula = () => (
  <svg
    aria-hidden="true"
    viewBox={NEBULA_VIEW_BOX}
    preserveAspectRatio="xMidYMid slice"
    className="pointer-events-none fixed inset-0 -z-10 size-full"
  >
    <StarPaths stars={stars} />
  </svg>
);
