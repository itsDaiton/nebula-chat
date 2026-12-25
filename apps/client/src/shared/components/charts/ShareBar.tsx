import { cn } from '@/shared/utils/cn';
import type { ShareBarProps } from '@/shared/types/types';

export const ShareBar = ({ share, active = false }: ShareBarProps) => (
  <div className="h-2 w-full bg-border overflow-hidden rounded-full" aria-hidden="true">
    <div
      className={cn('h-full rounded-full', active ? 'bg-foreground' : 'bg-muted-foreground')}
      style={{ width: `${Math.max(0, Math.min(1, share)) * 100}%` }}
    />
  </div>
);
