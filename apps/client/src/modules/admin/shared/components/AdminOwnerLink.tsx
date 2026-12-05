import { Link } from '@tanstack/react-router';
import type { AdminOwnerLinkProps } from '@/modules/admin/shared/types/types';
import { ADMIN_CELL } from '@/modules/admin/shared/utils/adminCell';
import { cn } from '@/shared/utils/cn';

/** A row's owner, linking to their detail without opening the row. */
export const AdminOwnerLink = ({ owner, className }: AdminOwnerLinkProps) => (
  <Link
    to="/admin/users"
    search={{ selected: owner.id }}
    onClick={(event) => event.stopPropagation()}
    className={cn(ADMIN_CELL.link, className)}
  >
    {owner.name}
  </Link>
);
