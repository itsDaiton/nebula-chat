import type { OutcomeIconProps } from '@/shared/types/types';
import { cn } from '@/shared/utils/cn';

export const OutcomeIcon = ({ icon: Icon, className }: OutcomeIconProps) => (
  <div className="mb-5">
    <Icon aria-hidden className={cn('size-5', className)} />
  </div>
);
