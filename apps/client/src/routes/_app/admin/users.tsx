import { createFileRoute } from '@tanstack/react-router';
import { UsersPage } from '@/modules/admin/users/UsersPage';
import { usersSearchSchema } from '@/modules/admin/users/utils/usersSearch';
import { openPanelOnEnter } from '@/routing/openPanelOnEnter';

export const Route = createFileRoute('/_app/admin/users')({
  validateSearch: usersSearchSchema,
  onEnter: openPanelOnEnter('selected'),
  component: UsersPage,
});
