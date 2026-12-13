import { Loader2Icon } from 'lucide-react';
import { cn } from '@/shared/utils/cn';
import type { PendingSpinnerProps } from '@/shared/types/types';

// <output> is the live region (implicit role="status") that Sonar S6819 prefers over a div with the role.
export const PendingSpinner = ({ label, className }: PendingSpinnerProps) => (
  <output
    aria-label={label}
    className={cn('grid place-items-center text-muted-foreground', className)}
  >
    <Loader2Icon className="size-6 animate-spin" />
  </output>
);
