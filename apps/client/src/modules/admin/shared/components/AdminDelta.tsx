import type { AdminDeltaProps } from '@/modules/admin/shared/types/types';
import { resources } from '@/resources';
import { cn } from '@/shared/utils/cn';

const arrows = { up: '▲', down: '▼', flat: '–' } as const;

/** A KPI's change against the previous period; a dash when there is nothing to compare. */
export const AdminDelta = ({ delta }: AdminDeltaProps) => (
  <div
    className={cn(
      'font-mono text-[11.5px]',
      delta?.direction === 'up' && 'text-success',
      delta?.direction === 'down' && 'text-destructive',
    )}
  >
    {delta ? `${arrows[delta.direction]} ${delta.text}` : '—'}{' '}
    <span className="text-faint">{resources.admin.overview.vsPrevious}</span>
  </div>
);
