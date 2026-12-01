import { createFileRoute } from '@tanstack/react-router';
import { UsersPage } from '@/modules/admin/components/UsersPage';
import { usersSearchSchema } from '@/modules/admin/utils/usersSearch';
import { usePanelStore } from '@/shared/stores/usePanelStore';

export const Route = createFileRoute('/_app/admin/users')({
  validateSearch: usersSearchSchema,
  // A link that names a User opens their detail even if the panel was left closed.
  onEnter: ({ search }) => {
    if (search.selected) usePanelStore.getState().openRight();
  },
  component: UsersPage,
});
