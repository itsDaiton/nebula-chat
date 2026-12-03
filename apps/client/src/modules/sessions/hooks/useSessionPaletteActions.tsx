import { useNavigate } from '@tanstack/react-router';
import { SquarePenIcon } from 'lucide-react';
import { useRegisterPaletteActions } from '@/modules/commandPalette/hooks/useRegisterPaletteActions';
import { resources } from '@/resources';
import { SHORTCUTS } from '@/shared/config/shortcuts';
import { useShortcut } from '@/shared/hooks/useShortcut';

export const useSessionPaletteActions = () => {
  const navigate = useNavigate();
  useShortcut(SHORTCUTS.newChat, () => void navigate({ to: '/' }));

  useRegisterPaletteActions([
    {
      id: 'new-chat',
      group: resources.commandPalette.actions,
      label: resources.commandPalette.newChat,
      keywords: ['session', 'conversation'],
      icon: <SquarePenIcon />,
      shortcut: SHORTCUTS.newChat,
      perform: () => void navigate({ to: '/' }),
    },
  ]);
};
