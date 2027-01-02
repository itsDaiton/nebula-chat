import { PendingSpinner } from '@/shared/components/PendingSpinner';
import { resources } from '@/resources';

export const SessionPending = () => (
  <PendingSpinner label={resources.auth.loading} className="h-dvh" />
);
