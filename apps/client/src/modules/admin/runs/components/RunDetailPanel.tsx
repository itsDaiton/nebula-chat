import { getRouteApi, useSearch } from '@tanstack/react-router';
import { EyeIcon } from 'lucide-react';
import type { RunDetailPanelProps, RunsSearch } from '@/modules/admin/runs/types/types';
import { RunFacts } from '@/modules/admin/runs/components/RunFacts';
import { AdminDetailEmpty } from '@/modules/admin/shared/components/AdminDetailEmpty';
import { useUrlSelection } from '@/modules/admin/shared/hooks/useUrlSelection';
import { adminRoute } from '@/modules/admin/shared/utils/adminRoute';
import { RunView } from '@/modules/inspector/components/RunView';
import { resources } from '@/resources';
import { Notice } from '@/shared/components/Notice';
import { PanelCloseButton } from '@/shared/components/PanelCloseButton';

const route = getRouteApi('/_app/admin/runs');
const text = resources.admin.runs.detail;

/** The Runs page's right panel: the Run whose id is `selected` in the URL, under a notice that reading it was audited. */
export const RunDetailPanel = ({ onClose }: RunDetailPanelProps) => {
  // Not strict: the panel can outlive its route for a render while the dashboard navigates away.
  const { selected } = useSearch({ strict: false });
  const { clear } = useUrlSelection(adminRoute<RunsSearch>(route));

  const close = () => {
    clear();
    onClose();
  };

  return (
    <div data-view="audited-run" className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <div className="flex shrink-0 items-center gap-2 px-3.5 pt-3.5">
        <h2 className="truncate text-base font-medium">{resources.inspector.views.run}</h2>
        <PanelCloseButton label={resources.admin.detail.close} onClick={close} />
      </div>
      {!selected && <AdminDetailEmpty hint={resources.admin.detail.empty} />}
      {selected && (
        <>
          <Notice icon={EyeIcon} className="mx-3.5 mt-3.5 shrink-0">
            {text.notice}
          </Notice>
          <RunFacts runId={selected} />
          <RunView runId={selected} audited />
        </>
      )}
    </div>
  );
};
