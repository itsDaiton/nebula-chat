import type { StepIoProps } from '@/modules/inspector/types/types';
import { formatJson } from '@/modules/inspector/utils/formatJson';

export const StepIo = ({ label, value }: StepIoProps) => (
  <section className="flex min-h-0 flex-col gap-1.5">
    <h3 className="text-xs font-medium text-muted-foreground">{label}</h3>
    <pre className="max-h-[32vh] overflow-auto rounded-md border border-border bg-raised px-2.5 py-2 font-mono text-2xs leading-[1.55] break-words whitespace-pre-wrap text-foreground-secondary">
      {formatJson(value)}
    </pre>
  </section>
);
