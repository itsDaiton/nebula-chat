import { Link } from '@tanstack/react-router';
import type { OwnerLinkProps } from '@/modules/admin/shared/types/types';
import { cn } from '@/shared/utils/cn';

/** The owner's name in a row, opening the owner in the Users page without opening the row. */
export const OwnerLink = ({ owner, className }: OwnerLinkProps) => (
  <Link
    to="/admin/users"
    search={{ selected: owner.id }}
    onClick={(event) => event.stopPropagation()}
    className={cn('rounded-sm hover:text-foreground hover:underline', className)}
  >
    {owner.name}
  </Link>
);
