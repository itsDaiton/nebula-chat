import type { NoticeProps } from '@/shared/types/types';
import { cn } from '@/shared/utils/cn';

const tones = {
  neutral: 'border-transparent bg-raised text-foreground-secondary',
  warning: 'border-warning/25 bg-warning/8 text-warning',
  destructive: 'border-destructive/25 bg-destructive/8 text-destructive',
};

/** A note beside the content it explains: an icon and a line or two, tinted by how much it matters. */
export const Notice = ({ icon: Icon, tone = 'neutral', className, children }: NoticeProps) => (
  <div
    role="note"
    className={cn('flex gap-2.5 rounded-md border px-3 py-2.5 text-sm', tones[tone], className)}
  >
    <Icon className="mt-0.5 size-3.5 shrink-0" />
    <div>{children}</div>
  </div>
);
