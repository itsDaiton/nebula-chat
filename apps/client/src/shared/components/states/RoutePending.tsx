import { PendingSpinner } from '@/shared/components/states/PendingSpinner';
import { resources } from '@/resources';

// The router's default while a loader or guard is awaited; a route with its own shell overrides it.
export const RoutePending = () => (
  <PendingSpinner label={resources.routing.loading} className="min-h-0 flex-1" />
);
