import { useQuery } from '@tanstack/react-query';
import { getRouteApi, useSearch } from '@tanstack/react-router';
import { AuditDetail } from '@/modules/admin/audit/components/AuditDetail';
import type { AuditDetailPanelProps, AuditSearch } from '@/modules/admin/audit/types/types';
import { auditQueryOptions } from '@/modules/admin/audit/utils/auditQueryOptions';
import { AdminDetailEmpty } from '@/modules/admin/shared/components/AdminDetailEmpty';
import { useUrlSelection } from '@/modules/admin/shared/hooks/useUrlSelection';
import { adminRoute } from '@/modules/admin/shared/utils/adminRoute';
import { resources } from '@/resources';
import { PanelCloseButton } from '@/shared/components/PanelCloseButton';

const route = getRouteApi('/_app/admin/audit');

/** The Audit page's right panel: the entry whose id is `selected` in the URL, read from the page the table shows. */
export const AuditDetailPanel = ({ onClose }: AuditDetailPanelProps) => {
  // Not strict: the panel can outlive its route for a render while the dashboard navigates away.
  const search = useSearch({ from: '/_app/admin/audit', shouldThrow: false });
  const { clear } = useUrlSelection(adminRoute<AuditSearch>(route));
  const { data } = useQuery({ ...auditQueryOptions(search ?? {}), enabled: Boolean(search) });
  const entry = data?.rows.find(({ id }) => id === search?.selected);

  const close = () => {
    clear();
    onClose();
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-[22px] overflow-y-auto p-3.5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="truncate text-base font-medium">{entry?.action}</h2>
        <PanelCloseButton label={resources.admin.detail.close} onClick={close} />
      </div>
      {entry ? (
        <AuditDetail entry={entry} />
      ) : (
        <AdminDetailEmpty hint={resources.admin.detail.empty} />
      )}
    </div>
  );
};
