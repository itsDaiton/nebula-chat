import type { ChartKeyProps } from '@/shared/types/types';

/** A series' swatch and name. */
export const ChartKey = ({ label, paint }: ChartKeyProps) => (
  <span className="flex min-w-0 items-center gap-1.5">
    <svg aria-hidden className="size-2 shrink-0">
      <rect width="8" height="8" rx="2" fill={paint} />
    </svg>
    <span className="truncate" title={label}>
      {label}
    </span>
  </span>
);
