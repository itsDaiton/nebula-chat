import type { AdminTargetCellProps } from '@/modules/admin/shared/types/types';

/** What an entry acted on: a User by email, anything else by its type and its id as inline code. */
export const AdminTargetCell = ({ entry }: AdminTargetCellProps) => {
  if (entry.targetLabel) return <span title={entry.targetId}>{entry.targetLabel}</span>;

  return (
    <span title={entry.targetId}>
      <span className="text-muted-foreground">{entry.targetType}</span>{' '}
      <code className="font-mono text-xs">{entry.targetId}</code>
    </span>
  );
};
