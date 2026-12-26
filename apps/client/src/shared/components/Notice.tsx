import type { NoticeProps } from '@/shared/types/types';
import { cn } from '@/shared/utils/cn';

const tones = {
  neutral: 'bg-raised',
  warning: 'bg-warning/8 [&>svg]:text-warning',
  destructive: 'bg-destructive/8 [&>svg]:text-destructive',
};

/** A note beside the content it explains: an icon and a line or two, its fill and icon tinted by how much it matters. */
export const Notice = ({ icon: Icon, tone = 'neutral', className, children }: NoticeProps) => (
  <div
    role="note"
    className={cn(
      'flex gap-2.5 rounded-md px-3 py-2.5 text-sm text-foreground-secondary',
      tones[tone],
      className,
    )}
  >
    <Icon className="mt-0.5 size-3.5 shrink-0" />
    <div className="min-w-0">{children}</div>
  </div>
);
