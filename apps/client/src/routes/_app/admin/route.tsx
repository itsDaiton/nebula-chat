import { createFileRoute } from '@tanstack/react-router';
import { AdminLayout } from '@/modules/admin/AdminLayout';
import { AdminPending } from '@/modules/admin/shared/components/page/AdminPending';
import { requireTwoFactorAdmin } from '@/modules/admin/shared/utils/adminGuard';

// The admin dashboard: only an Admin whose auth session passed 2FA gets in; the rest see not-found or are sent to Settings.
export const Route = createFileRoute('/_app/admin')({
  beforeLoad: ({ context }) => requireTwoFactorAdmin(context.queryClient),
  pendingComponent: AdminPending,
  component: AdminLayout,
});
