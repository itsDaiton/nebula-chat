import { PendingSpinner } from '@/shared/components/states/PendingSpinner';
import { resources } from '@/resources';

export const SessionPending = () => (
  <PendingSpinner label={resources.auth.loading} className="h-dvh" />
);
