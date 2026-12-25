import type { AdminFactsProps } from '@/modules/admin/shared/types/types';

/** Label and value pairs in a right panel, the values right-aligned. */
export const AdminFacts = ({ facts }: AdminFactsProps) => (
  <dl className="grid grid-cols-[auto_1fr] items-baseline gap-x-3 gap-y-[9px] text-sm">
    {facts.map(([term, value]) => (
      <div key={term} className="contents">
        <dt className="text-muted-foreground">{term}</dt>
        <dd className="min-w-0 text-right wrap-anywhere text-foreground-secondary tabular-nums">
          {value}
        </dd>
      </div>
    ))}
  </dl>
);
