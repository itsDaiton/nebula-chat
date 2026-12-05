import { createFileRoute } from '@tanstack/react-router';
import { OverviewPage } from '@/modules/admin/overview/OverviewPage';
import { overviewSearchSchema } from '@/modules/admin/overview/utils/overviewSearch';

// No row to select here, so the layout shows no right panel.
export const Route = createFileRoute('/_app/admin/')({
  validateSearch: overviewSearchSchema,
  component: OverviewPage,
});
