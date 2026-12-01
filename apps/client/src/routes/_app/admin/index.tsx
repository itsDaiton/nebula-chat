import { createFileRoute } from '@tanstack/react-router';
import { OverviewPage } from '@/modules/admin/components/OverviewPage';
import { overviewSearchSchema } from '@/modules/admin/utils/overviewSearch';

// No row to select here, so the layout shows no right panel.
export const Route = createFileRoute('/_app/admin/')({
  validateSearch: overviewSearchSchema,
  component: OverviewPage,
});
