import { useNavigate } from '@tanstack/react-router';
import { PanelLeftIcon, SearchIcon, SquarePenIcon } from 'lucide-react';
import { resources } from '@/resources';
import { IconAction } from '@/shared/components/layout/IconAction';
import { SHORTCUTS } from '@/shared/config/shortcuts';
import { useShortcutLabel } from '@/shared/hooks/useShortcutLabel';
import type { ClosedPanelActionsProps } from '@/shared/types/types';

/** What the closed left panel leaves in the sheet's header: opening it again, a new chat and search. */
export const ClosedPanelActions = ({
  onOpenPanel,
  onOpenSearch,
  toggleRef,
}: ClosedPanelActionsProps) => {
  const navigate = useNavigate();
  const panelShortcut = useShortcutLabel(SHORTCUTS.toggleLeftPanel);
  const newChatShortcut = useShortcutLabel(SHORTCUTS.newChat);
  const searchShortcut = useShortcutLabel(SHORTCUTS.search);

  return (
    <>
      <IconAction
        ref={toggleRef}
        label={resources.shell.togglePanel.left}
        shortcut={panelShortcut}
        pressed={false}
        onClick={onOpenPanel}
      >
        <PanelLeftIcon />
      </IconAction>
      <IconAction
        label={resources.sidebar.newChat}
        shortcut={newChatShortcut}
        onClick={() => void navigate({ to: '/' })}
      >
        <SquarePenIcon />
      </IconAction>
      <IconAction label={resources.shell.search} shortcut={searchShortcut} onClick={onOpenSearch}>
        <SearchIcon />
      </IconAction>
      <span aria-hidden className="mr-2 ml-1 h-[18px] w-px shrink-0 bg-border-strong" />
    </>
  );
};
