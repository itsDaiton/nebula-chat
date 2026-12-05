import { createFileRoute } from '@tanstack/react-router';
import { UsagePage } from '@/modules/admin/usage/UsagePage';
import { usageSearchSchema } from '@/modules/admin/usage/utils/usageSearch';
import { usePanelStore } from '@/shared/stores/usePanelStore';

export const Route = createFileRoute('/_app/admin/usage')({
  validateSearch: usageSearchSchema,
  // A link that pins a Model opens its detail even if the panel was left closed.
  onEnter: ({ search }) => {
    if (search.pinned) usePanelStore.getState().openRight();
  },
  component: UsagePage,
});
