import { UserIcon } from 'lucide-react';
import { AdminFilterChip } from '@/modules/admin/shared/components/AdminFilterChip';
import { useAdminUser } from '@/modules/admin/shared/hooks/useAdminUser';
import type { AdminOwnerFilterProps } from '@/modules/admin/shared/types/types';
import { resources } from '@/resources';

const { filter: text } = resources.admin.sessions;

/** The owner the table is narrowed to; it exists only while the URL names one, and the × lifts it. */
export const AdminOwnerFilter = ({ userId, onClear }: AdminOwnerFilterProps) => {
  const { data } = useAdminUser(userId);

  return (
    <AdminFilterChip
      active
      clearLabel={resources.admin.audit.filter.clear(text.owner)}
      onClear={onClear}
    >
      <span className="inline-flex h-full items-center gap-1.5 px-2.5 [&_svg]:size-3.5 [&_svg]:text-muted-foreground">
        <UserIcon />
        {text.ownerIs(data?.name ?? userId)}
      </span>
    </AdminFilterChip>
  );
};
