import type { UserStatusBadgeProps } from '@/modules/admin/users/types/types';
import { ADMIN_BADGE } from '@/modules/admin/shared/utils/adminBadge';
import { USER_STATUS_BADGE } from '@/modules/admin/users/utils/userStatusBadge';
import { resources } from '@/resources';
import { Badge } from '@/shared/components/ui/badge';
import { cn } from '@/shared/utils/cn';

export const UserStatusBadge = ({ status }: UserStatusBadgeProps) => (
  <Badge variant="outline" className={cn(ADMIN_BADGE, USER_STATUS_BADGE[status])}>
    {resources.admin.users.statuses[status]}
  </Badge>
);
