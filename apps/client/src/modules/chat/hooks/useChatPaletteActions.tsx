import { ChevronsUpDownIcon, WorkflowIcon } from 'lucide-react';
import { useRunMode } from '@/modules/chat/hooks/useRunMode';
import { useModelPickerStore } from '@/modules/chat/stores/useModelPickerStore';
import { useRegisterPaletteActions } from '@/modules/commandPalette/hooks/useRegisterPaletteActions';
import { resources } from '@/resources';
import { SHORTCUTS } from '@/shared/config/shortcuts';
import { useShortcut } from '@/shared/hooks/useShortcut';

export const useChatPaletteActions = () => {
  const setPickerOpen = useModelPickerStore((state) => state.setOpen);
  const { replyMode, block, toggleRunMode } = useRunMode();
  // A Run's Agents pick their own Models, so its composer has no picker to open.
  const hasPicker = replyMode === 'direct';
  useShortcut(SHORTCUTS.switchModel, () => {
    if (hasPicker) setPickerOpen(true);
  });

  useRegisterPaletteActions([
    {
      id: 'toggle-run',
      group: resources.commandPalette.actions,
      label: resources.commandPalette.toggleRun,
      keywords: ['run', 'agents', 'mode'],
      icon: <WorkflowIcon />,
      // Only a new chat picks its Reply mode (ADR-0035), so nothing is offered where the toggle is disabled.
      visible: block === null,
      perform: toggleRunMode,
    },
    {
      id: 'switch-model',
      group: resources.commandPalette.actions,
      label: resources.commandPalette.switchModel,
      keywords: ['model', 'gpt', 'claude', 'provider'],
      icon: <ChevronsUpDownIcon />,
      shortcut: SHORTCUTS.switchModel,
      visible: hasPicker,
      perform: () => setPickerOpen(true),
    },
  ]);
};
