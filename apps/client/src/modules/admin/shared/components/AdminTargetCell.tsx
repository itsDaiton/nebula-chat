import type { AdminTargetCellProps } from '@/modules/admin/shared/types/types';

/** What an entry acted on: a User by email, anything else by its type and its id as inline code. */
export const AdminTargetCell = ({ entry }: AdminTargetCellProps) => {
  if (entry.targetLabel) return <span title={entry.targetId}>{entry.targetLabel}</span>;

  return (
    <span>
      <span className="font-sans text-muted-foreground">{entry.targetType}</span>{' '}
      <code className="inline-block max-w-full rounded-[5px] border border-border bg-raised px-1.5 py-px font-mono text-[11.5px]">
        {entry.targetId}
      </code>
    </span>
  );
};
