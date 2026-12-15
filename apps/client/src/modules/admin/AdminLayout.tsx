import { Outlet, useMatch, useRouterState } from '@tanstack/react-router';
import type { ComponentType } from 'react';
import { AdminNav } from '@/modules/admin/shared/components/AdminNav';
import { AuditDetailPanel } from '@/modules/admin/audit/components/AuditDetailPanel';
import { LogLevelPanel } from '@/modules/admin/operations/components/LogLevelPanel';
import { RunDetailPanel } from '@/modules/admin/runs/components/RunDetailPanel';
import { SessionMetaPanel } from '@/modules/admin/sessions/components/SessionMetaPanel';
import { UsageDetailPanel } from '@/modules/admin/usage/components/UsageDetailPanel';
import { UserDetailPanel } from '@/modules/admin/users/components/UserDetailPanel';
import { AppShell } from '@/shared/components/layout/AppShell';
import type { AdminPanelProps } from '@/modules/admin/shared/types/types';

// A page with a right panel is listed here; the others hide it.
const panels: Record<string, ComponentType<AdminPanelProps>> = {
  '/admin/audit': AuditDetailPanel,
  '/admin/operations': LogLevelPanel,
  '/admin/runs': RunDetailPanel,
  '/admin/usage': UsageDetailPanel,
  '/admin/users': UserDetailPanel,
};

/** The admin dashboard inside the redesigned shell: its navigation on the left, a row's detail on the right. */
export const AdminLayout = () => {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const isTranscript = Boolean(
    useMatch({ from: '/_app/admin/sessions_/$sessionId', shouldThrow: false }),
  );
  const Panel = isTranscript ? SessionMetaPanel : panels[pathname];

  return (
    <AppShell
      renderLeftPanel={(onNavigate) => <AdminNav onNavigate={onNavigate} />}
      renderRightPanel={(onClose) => (Panel ? <Panel onClose={onClose} /> : null)}
      hideRightPanel={!Panel}
    >
      <Outlet />
    </AppShell>
  );
};
