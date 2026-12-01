import { MoonIcon, SunIcon } from 'lucide-react';
import { useRegisterPaletteActions } from '@/modules/commandPalette/hooks/useRegisterPaletteActions';
import { resources } from '@/resources';
import { SHORTCUTS } from '@/shared/config/shortcuts';
import { useShortcut } from '@/shared/hooks/useShortcut';
import { useThemeMode } from '@/shared/hooks/useThemeMode';

/** The actions no feature module owns. */
export const useDefaultPaletteActions = () => {
  const { themeMode, toggleThemeMode } = useThemeMode();
  useShortcut(SHORTCUTS.toggleTheme, toggleThemeMode);

  useRegisterPaletteActions([
    {
      id: 'toggle-theme',
      group: resources.commandPalette.actions,
      label: resources.commandPalette.toggleTheme,
      keywords: ['dark', 'light', 'color mode'],
      icon: themeMode === 'dark' ? <SunIcon /> : <MoonIcon />,
      shortcut: SHORTCUTS.toggleTheme,
      perform: toggleThemeMode,
    },
  ]);
};
