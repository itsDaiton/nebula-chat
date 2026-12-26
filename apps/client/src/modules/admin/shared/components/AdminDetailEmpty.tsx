import { MousePointerClickIcon } from 'lucide-react';
import type { AdminDetailEmptyProps } from '@/modules/admin/shared/types/types';
import { resources } from '@/resources';
import { StateMessage } from '@/shared/components/StateMessage';

/** What an admin page's right panel shows until a row, a Model or an Agent is picked. */
export const AdminDetailEmpty = ({ hint }: AdminDetailEmptyProps) => (
  <StateMessage
    icon={MousePointerClickIcon}
    title={resources.admin.detail.emptyTitle}
    description={hint}
  />
);
