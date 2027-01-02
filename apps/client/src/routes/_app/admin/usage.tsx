import { createFileRoute } from '@tanstack/react-router';
import { UsagePage } from '@/modules/admin/usage/UsagePage';
import { usageSearchSchema } from '@/modules/admin/usage/utils/search';
import { openPanelOnEnter } from '@/routing/openPanelOnEnter';

export const Route = createFileRoute('/_app/admin/usage')({
  validateSearch: usageSearchSchema,
  onEnter: openPanelOnEnter('pinned'),
  component: UsagePage,
});
