import { resources } from '@/resources';
import { Skeleton } from '@/shared/components/ui/skeleton';

// Widths of the first two bars, varied so the block reads as text rather than a grid.
const ROWS = [
  [14, 17],
  [16, 22],
  [18, 21],
  [15, 20],
  [17, 19],
  [14, 18],
  [16, 17],
  [18, 22],
  [15, 21],
  [17, 20],
  [14, 19],
] as const;

/** Rows of grey bars in the shape of an admin table. */
export const AdminTableSkeleton = () => (
  <output
    aria-label={resources.admin.table.loading}
    className="flex flex-col px-6 pt-1 max-sm:px-4"
  >
    {ROWS.map(([name, detail]) => (
      <span
        key={`${name}-${detail}`}
        className="flex h-[45px] items-center gap-[5%] border-t border-border"
      >
        <Skeleton className="h-3 shrink-0" style={{ width: `${name}%` }} />
        <Skeleton className="h-3 shrink-0" style={{ width: `${detail}%` }} />
        <Skeleton className="h-5 w-[9%] shrink-0" />
        <Skeleton className="h-3 w-[7%] shrink-0" />
        <Skeleton className="h-3 w-[5%] shrink-0" />
      </span>
    ))}
  </output>
);
