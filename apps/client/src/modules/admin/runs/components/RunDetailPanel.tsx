import { getRouteApi, useSearch } from '@tanstack/react-router';
import { EyeIcon, XIcon } from 'lucide-react';
import type { RunDetailPanelProps, RunsSearch } from '@/modules/admin/runs/types/types';
import { RunFacts } from '@/modules/admin/runs/components/RunFacts';
import { useUrlSelection } from '@/modules/admin/shared/hooks/useUrlSelection';
import { adminRoute } from '@/modules/admin/shared/utils/adminRoute';
import { RunView } from '@/modules/inspector/components/RunView';
import { resources } from '@/resources';
import { IconButton } from '@/shared/components/ui/icon-button';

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
      <header className="mt-3 mr-3.5 mb-1.5 ml-1.5 flex shrink-0 items-center gap-2.5 rounded-lg bg-raised px-3.5 py-[9px] text-sm text-foreground-secondary">
        <EyeIcon className="size-3.5 shrink-0" />
        <p>{selected ? text.notice : resources.admin.detail.empty}</p>
        <IconButton
          variant="ghost"
          size="icon"
          label={resources.admin.detail.close}
          className="ml-auto size-7 max-sm:size-11 text-muted-foreground"
          onClick={close}
        >
          <XIcon />
        </IconButton>
      </header>
      {selected && (
        <>
          <RunFacts runId={selected} />
          <RunView runId={selected} audited />
        </>
      )}
    </div>
  );
};
