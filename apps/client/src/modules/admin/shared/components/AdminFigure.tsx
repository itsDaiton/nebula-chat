import { AdminDelta } from '@/modules/admin/shared/components/AdminDelta';
import type { AdminFigureProps } from '@/modules/admin/shared/types/types';
import { cn } from '@/shared/utils/cn';

/** One figure in the row beside a chart: its name, value and change. The one the chart draws is raised. */
export const AdminFigure = ({ label, value, delta, active, onSelect }: AdminFigureProps) => {
  const className = cn(
    'flex min-w-0 flex-col items-start gap-[3px] rounded-lg px-3.5 py-2.5 text-left',
    active && 'bg-raised',
  );
  const content = (
    <>
      <span className="-mr-2.5 self-stretch truncate text-sm text-muted-foreground" title={label}>
        {label}
      </span>
      <span className="text-xl font-medium tracking-[-0.02em] tabular-nums">{value}</span>
      <AdminDelta delta={delta} />
    </>
  );

  return onSelect ? (
    <button
      type="button"
      aria-pressed={active}
      onClick={onSelect}
      className={cn(className, !active && 'hover:bg-hover')}
    >
      {content}
    </button>
  ) : (
    <div role="group" aria-label={label} className={className}>
      {content}
    </div>
  );
};
