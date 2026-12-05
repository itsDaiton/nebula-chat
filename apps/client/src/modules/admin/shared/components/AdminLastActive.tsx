import type { AdminLastActiveProps } from '@/modules/admin/shared/types/types';
import { useNow } from '@/shared/hooks/useNow';
import { formatLongRelativeTime, formatRelativeTime } from '@/shared/utils/format/relativeTime';

/** How long ago a User was last active: `6d` in the table, `6 days ago` in the detail. */
export const AdminLastActive = ({ at, long = false }: AdminLastActiveProps) => {
  const now = useNow();
  return <time dateTime={at}>{(long ? formatLongRelativeTime : formatRelativeTime)(at, now)}</time>;
};
