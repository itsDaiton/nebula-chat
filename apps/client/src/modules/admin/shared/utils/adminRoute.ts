import type { AdminRouteApi } from '@/modules/admin/shared/types/types';

/** A route's search and navigate typed as the slice the admin table hooks use, which TanStack's route types do not unify with. */
export const adminRoute = <TSearch>(route: object) => route as unknown as AdminRouteApi<TSearch>;
