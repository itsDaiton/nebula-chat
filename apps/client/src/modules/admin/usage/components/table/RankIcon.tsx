import { WorkflowIcon } from 'lucide-react';
import type { RankedRowProps } from '@/modules/admin/usage/types/types';
import { ProviderLogo } from '@/shared/components/brand/ProviderLogo';

/** A row's mark: the Provider's logo, a Run's or Agent's icon, or an empty column for Other. */
export const RankIcon = ({ row }: Pick<RankedRowProps, 'row'>) => (
  <span className="grid place-items-center">
    {row.provider ? (
      <ProviderLogo provider={row.provider} className="size-3.5" />
    ) : (
      row.kind !== 'other' && <WorkflowIcon className="size-3.5 text-muted-foreground" />
    )}
  </span>
);
