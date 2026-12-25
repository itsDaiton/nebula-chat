import { ArrowDownIcon, ArrowUpIcon, MinusIcon } from 'lucide-react';
import type { AdminDeltaProps } from '@/modules/admin/shared/types/types';
import { resources } from '@/resources';
import { DASH } from '@/shared/utils/format/dash';
import { cn } from '@/shared/utils/cn';

const { delta: directions, vsPrevious } = resources.admin.overview;
const icons = { up: ArrowUpIcon, down: ArrowDownIcon, flat: MinusIcon } as const;

/** A KPI's change against the previous period; a dash when there is nothing to compare. */
export const AdminDelta = ({ delta, versus }: AdminDeltaProps) => {
  const Icon = delta && icons[delta.direction];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 text-sm font-medium tabular-nums',
        delta?.direction === 'up' && 'text-success',
        delta?.direction === 'down' && 'text-destructive',
      )}
    >
      {Icon && <Icon aria-hidden className="size-3" />}
      <span>
        {delta ? (
          <>
            <span className="sr-only">{directions[delta.direction]} </span>
            {delta.text}
          </>
        ) : (
          DASH
        )}
      </span>{' '}
      <span className={versus ? 'font-normal text-muted-foreground' : 'sr-only'}>
        {versus ?? vsPrevious}
      </span>
    </span>
  );
};
