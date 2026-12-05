import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { XIcon } from 'lucide-react';
import { AuditDetail } from '@/modules/admin/audit/components/AuditDetail';
import type { AuditDetailPanelProps } from '@/modules/admin/audit/types/types';
import { auditQueryOptions } from '@/modules/admin/audit/utils/auditQueryOptions';
import { resources } from '@/resources';
import { IconButton } from '@/shared/components/ui/icon-button';

/** The Audit page's right panel: the entry whose id is `selected` in the URL, read from the page the table shows. */
export const AuditDetailPanel = ({ onClose }: AuditDetailPanelProps) => {
  // Not strict: the panel can outlive its route for a render while the dashboard navigates away.
  const search = useSearch({ from: '/_app/admin/audit', shouldThrow: false });
  const navigate = useNavigate({ from: '/admin/audit' });
  const { data } = useQuery({ ...auditQueryOptions(search ?? {}), enabled: Boolean(search) });
  const entry = data?.rows.find(({ id }) => id === search?.selected);

  const close = () => {
    void navigate({ search: (previous) => ({ ...previous, selected: undefined }), replace: true });
    onClose();
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto p-3.5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="truncate font-mono text-[13px] font-medium">{entry?.action}</h2>
        <IconButton
          variant="ghost"
          size="icon"
          label={resources.admin.detail.close}
          onClick={close}
        >
          <XIcon />
        </IconButton>
      </div>
      {entry ? (
        <AuditDetail entry={entry} />
      ) : (
        <p className="text-[12.5px] text-muted-foreground">{resources.admin.detail.empty}</p>
      )}
    </div>
  );
};
