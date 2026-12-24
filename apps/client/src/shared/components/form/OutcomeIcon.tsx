import type { OutcomeIconProps } from '@/shared/types/types';
import { cn } from '@/shared/utils/cn';

export const OutcomeIcon = ({ icon: Icon, className, framed = false }: OutcomeIconProps) => (
  <div
    className={
      framed
        ? 'mb-3.5 flex size-10 items-center justify-center rounded-lg border border-border-strong'
        : 'mb-5'
    }
  >
    <Icon aria-hidden className={cn(framed ? 'size-[18px]' : 'size-5', className)} />
  </div>
);
