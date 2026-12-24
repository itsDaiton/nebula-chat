import { BanIcon, CircleXIcon, TriangleAlertIcon, type LucideIcon } from 'lucide-react';
import type { RunEndNoticeProps, RunSummary } from '@/modules/runs/types/types';
import { explainRunEnd } from '@/modules/runs/utils/explainRunEnd';
import { cn } from '@/shared/utils/cn';

const looks: Partial<
  Record<NonNullable<RunSummary['status']>, { icon: LucideIcon; tone?: string }>
> = {
  partial: { icon: TriangleAlertIcon, tone: 'text-warning' },
  failed: { icon: CircleXIcon, tone: 'text-destructive' },
  cancelled: { icon: BanIcon },
};

/** Why the Run ended short of `completed`; nothing for one that completed or is still going. */
export const RunEndNotice = ({ run, className }: RunEndNoticeProps) => {
  const explanation = explainRunEnd(run);
  const look = run.status && looks[run.status];
  if (!explanation || !look) return null;
  const { icon: Icon, tone } = look;

  return (
    <div
      role="note"
      className={cn('flex gap-2.5 text-sm leading-normal text-foreground-secondary', className)}
    >
      <Icon className={cn('mt-0.5 size-4 shrink-0', tone)} />
      <p>
        <span className={cn('font-medium', tone)}>{explanation.title}</span>{' '}
        <span>{explanation.reason}</span>
      </p>
    </div>
  );
};
