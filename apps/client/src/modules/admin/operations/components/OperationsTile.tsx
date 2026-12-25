import type { OperationsTileProps } from '@/modules/admin/operations/types/types';
import { cn } from '@/shared/utils/cn';

/** One large figure with its breakdown underneath. */
export const OperationsTile = ({ label, note, className, children }: OperationsTileProps) => (
  <section
    aria-label={label}
    className={cn(
      'rounded-xl bg-raised px-5 py-[18px] text-sm leading-[1.6] text-muted-foreground',
      className,
    )}
  >
    <div>{label}</div>
    <div className="mt-1.5 mb-1 flex items-center gap-3 text-3xl leading-[1.2] font-medium tracking-[-0.045em] text-foreground tabular-nums">
      {children}
    </div>
    <div>{note}</div>
  </section>
);
