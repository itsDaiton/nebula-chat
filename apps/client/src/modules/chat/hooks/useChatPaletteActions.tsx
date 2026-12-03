import { ChevronsUpDownIcon } from 'lucide-react';
import { useModelPickerStore } from '@/modules/chat/stores/useModelPickerStore';
import { useRegisterPaletteActions } from '@/modules/commandPalette/hooks/useRegisterPaletteActions';
import { resources } from '@/resources';
import { SHORTCUTS } from '@/shared/config/shortcuts';
import { useShortcut } from '@/shared/hooks/useShortcut';

export const useChatPaletteActions = () => {
  const setPickerOpen = useModelPickerStore((state) => state.setOpen);
  useShortcut(SHORTCUTS.switchModel, () => setPickerOpen(true));

  useRegisterPaletteActions([
    {
      id: 'switch-model',
      group: resources.commandPalette.actions,
      label: resources.commandPalette.switchModel,
      keywords: ['model', 'gpt', 'claude', 'provider'],
      icon: <ChevronsUpDownIcon />,
      shortcut: SHORTCUTS.switchModel,
      perform: () => setPickerOpen(true),
    },
  ]);
};
