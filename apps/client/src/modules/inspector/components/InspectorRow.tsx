import type { InspectorRowProps } from '@/modules/inspector/types/types';
import { cn } from '@/shared/utils/cn';

export const InspectorRow = ({ label, value, tone }: InspectorRowProps) => (
  <>
    <dt className="text-muted-foreground">{label}</dt>
    <dd
      className={cn(
        'flex min-w-0 items-center justify-end gap-1.5 text-right tabular-nums',
        tone === 'destructive' ? 'text-destructive' : 'text-foreground-secondary',
      )}
    >
      {value}
    </dd>
  </>
);
