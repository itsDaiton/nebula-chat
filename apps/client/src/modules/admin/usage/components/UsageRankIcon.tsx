import { WorkflowIcon } from 'lucide-react';
import type { UsageRankedRowProps } from '@/modules/admin/usage/types/types';
import { ProviderLogo } from '@/shared/components/ProviderLogo';

/** A row's mark: the Provider's logo, a Run's or Agent's icon, or an empty column for Other. */
export const UsageRankIcon = ({ row }: Pick<UsageRankedRowProps, 'row'>) => (
  <span className="grid place-items-center">
    {row.provider ? (
      <ProviderLogo provider={row.provider} className="size-3.5" />
    ) : (
      row.kind !== 'other' && <WorkflowIcon className="size-3.5 text-muted-foreground" />
    )}
  </span>
);
