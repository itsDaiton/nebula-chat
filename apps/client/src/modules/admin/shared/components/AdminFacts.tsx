import type { AdminFactsProps } from '@/modules/admin/shared/types/types';

/** Label and value pairs in a right panel, the values right-aligned in mono. */
export const AdminFacts = ({ facts }: AdminFactsProps) => (
  <dl className="grid grid-cols-[auto_1fr] items-baseline gap-x-4 gap-y-2.5 text-[12.5px]">
    {facts.map(([term, value]) => (
      <div key={term} className="contents">
        <dt className="text-muted-foreground">{term}</dt>
        <dd className="min-w-0 text-right font-mono text-xs break-all text-foreground-secondary tabular-nums">
          {value}
        </dd>
      </div>
    ))}
  </dl>
);
