import { MousePointerClickIcon } from 'lucide-react';
import type { DetailEmptyProps } from '@/modules/admin/shared/types/types';
import { resources } from '@/resources';
import { StateMessage } from '@/shared/components/states/StateMessage';

/** What an admin page's right panel shows until a row, a Model or an Agent is picked. */
export const DetailEmpty = ({ hint }: DetailEmptyProps) => (
  <StateMessage
    icon={MousePointerClickIcon}
    title={resources.admin.detail.emptyTitle}
    description={hint}
  />
);
