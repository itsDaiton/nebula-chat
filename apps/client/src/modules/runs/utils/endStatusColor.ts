import type { RunStatus } from '@/libs/api/generated/model/runStatus';

const colors: Partial<Record<RunStatus, string>> = {
  completed: 'text-success',
  partial: 'text-warning',
  failed: 'text-destructive',
};

/** The text colour an ended Run's status takes; status colours mark status only, so anything else stays neutral. */
export const endStatusColor = (status: RunStatus) => colors[status] ?? 'text-muted-foreground';
