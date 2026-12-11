import { createFileRoute } from '@tanstack/react-router';
import { RunsPage } from '@/modules/admin/runs/RunsPage';
import { runsSearchSchema } from '@/modules/admin/runs/utils/runsSearch';
import { openPanelOnEnter } from '@/routing/openPanelOnEnter';

export const Route = createFileRoute('/_app/admin/runs')({
  validateSearch: runsSearchSchema,
  onEnter: openPanelOnEnter('selected'),
  component: RunsPage,
});
