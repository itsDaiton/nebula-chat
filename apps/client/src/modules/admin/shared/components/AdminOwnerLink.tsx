import { Link } from '@tanstack/react-router';
import type { AdminOwnerLinkProps } from '@/modules/admin/shared/types/types';
import { cn } from '@/shared/utils/cn';

/** The owner's name in a row, opening the owner in the Users page without opening the row. */
export const AdminOwnerLink = ({ owner, className }: AdminOwnerLinkProps) => (
  <Link
    to="/admin/users"
    search={{ selected: owner.id }}
    onClick={(event) => event.stopPropagation()}
    className={cn(
      'rounded-sm hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none',
      className,
    )}
  >
    {owner.name}
  </Link>
);
