import { SettingsIcon } from 'lucide-react';
import { useRegisterPaletteActions } from '@/modules/commandPalette/hooks/useRegisterPaletteActions';
import { useSettingsDialogStore } from '@/modules/settings/stores/useSettingsDialogStore';
import { resources } from '@/resources';
import { SHORTCUTS } from '@/shared/config/shortcuts';
import { useShortcut } from '@/shared/hooks/useShortcut';

export const useSettingsPaletteActions = () => {
  const openSettings = useSettingsDialogStore((state) => state.openSettings);
  useShortcut(SHORTCUTS.settings, () => openSettings());

  useRegisterPaletteActions([
    {
      id: 'open-settings',
      group: resources.commandPalette.actions,
      label: resources.commandPalette.openSettings,
      keywords: ['preferences', 'account', 'profile'],
      icon: <SettingsIcon />,
      shortcut: SHORTCUTS.settings,
      perform: () => openSettings(),
    },
  ]);
};
