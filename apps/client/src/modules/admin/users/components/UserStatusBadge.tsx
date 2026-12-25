import type { UserStatusBadgeProps } from '@/modules/admin/users/types/types';
import { USER_STATUS_BADGE } from '@/modules/admin/users/utils/userStatusBadge';
import { resources } from '@/resources';
import { Badge } from '@/shared/components/ui/badge';
import { cn } from '@/shared/utils/cn';

export const UserStatusBadge = ({ status, onPanel = false }: UserStatusBadgeProps) => (
  <Badge variant="secondary" className={cn(onPanel && 'bg-hover', USER_STATUS_BADGE[status])}>
    {resources.admin.users.statuses[status]}
  </Badge>
);
