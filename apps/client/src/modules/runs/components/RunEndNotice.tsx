import { BanIcon, CircleXIcon, TriangleAlertIcon } from 'lucide-react';
import type { RunEndNoticeProps, RunSummary } from '@/modules/runs/types/types';
import { explainRunEnd } from '@/modules/runs/utils/explainRunEnd';
import { Notice } from '@/shared/components/Notice';
import type { NoticeProps } from '@/shared/types/types';

const looks: Partial<
  Record<NonNullable<RunSummary['status']>, Pick<NoticeProps, 'icon' | 'tone'>>
> = {
  partial: { icon: TriangleAlertIcon, tone: 'warning' },
  failed: { icon: CircleXIcon, tone: 'destructive' },
  cancelled: { icon: BanIcon, tone: 'neutral' },
};

/** Why the Run ended short of `completed`; nothing for one that completed or is still going. */
export const RunEndNotice = ({ run, className }: RunEndNoticeProps) => {
  const explanation = explainRunEnd(run);
  const look = run.status && looks[run.status];
  if (!explanation || !look) return null;

  return (
    <Notice {...look} className={className}>
      <span className="font-medium">{explanation.title}</span>{' '}
      <span className="text-foreground-secondary">{explanation.reason}</span>
    </Notice>
  );
};
