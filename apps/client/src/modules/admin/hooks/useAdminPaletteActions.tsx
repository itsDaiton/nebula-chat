import { useNavigate } from '@tanstack/react-router';
import { LayoutDashboardIcon } from 'lucide-react';
import { useAuth } from '@/modules/auth/hooks/useAuth';
import { useRegisterPaletteActions } from '@/modules/commandPalette/hooks/useRegisterPaletteActions';
import { resources } from '@/resources';
import { SHORTCUTS } from '@/shared/config/shortcuts';
import { useShortcut } from '@/shared/hooks/useShortcut';

export const useAdminPaletteActions = () => {
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const openAdmin = () => void navigate({ to: '/admin' });
  useShortcut(SHORTCUTS.openAdmin, () => isAdmin && openAdmin());

  useRegisterPaletteActions([
    {
      id: 'open-admin',
      group: resources.commandPalette.admin,
      label: resources.commandPalette.openAdmin,
      keywords: ['dashboard', 'users'],
      icon: <LayoutDashboardIcon />,
      badge: resources.account.admin,
      shortcut: SHORTCUTS.openAdmin,
      visible: isAdmin,
      perform: openAdmin,
    },
  ]);
};
