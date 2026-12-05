import { createFileRoute } from '@tanstack/react-router';
import { UsersPage } from '@/modules/admin/users/UsersPage';
import { usersSearchSchema } from '@/modules/admin/users/utils/usersSearch';
import { usePanelStore } from '@/shared/stores/usePanelStore';

export const Route = createFileRoute('/_app/admin/users')({
  validateSearch: usersSearchSchema,
  // A link that names a User opens their detail even if the panel was left closed.
  onEnter: ({ search }) => {
    if (search.selected) usePanelStore.getState().openRight();
  },
  component: UsersPage,
});
