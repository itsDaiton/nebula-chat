import type { StepIoProps } from '@/modules/inspector/types/types';
import { formatJson } from '@/modules/inspector/utils/formatJson';
import { cn } from '@/shared/utils/cn';

export const StepIo = ({ label, value, isProse = false, isError = false }: StepIoProps) => (
  <section className="flex min-h-0 flex-col gap-2">
    <h3 className="text-xs font-medium text-muted-foreground">{label}</h3>
    <pre
      className={cn(
        'max-h-[32vh] overflow-auto rounded-lg bg-raised px-4 py-3.5 leading-relaxed break-words whitespace-pre-wrap',
        isProse ? 'font-sans text-sm' : 'font-mono text-xs',
        isError && 'text-destructive',
      )}
    >
      {formatJson(value)}
    </pre>
  </section>
);
