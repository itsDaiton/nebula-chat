import { PanelLeftIcon } from 'lucide-react';
import { resources } from '@/resources';
import { NebulaLogo } from '@/shared/components/brand/NebulaLogo';
import { IconAction } from '@/shared/components/layout/IconAction';
import { SHORTCUTS } from '@/shared/config/shortcuts';
import { useShortcutLabel } from '@/shared/hooks/useShortcutLabel';
import type { PanelTopProps } from '@/shared/types/types';

/** The top of the left panel: the logo and the button that closes the panel. */
export const PanelTop = ({ onToggle, toggleRef }: PanelTopProps) => {
  const shortcut = useShortcutLabel(SHORTCUTS.toggleLeftPanel);

  return (
    <div className="mb-3 flex h-9 shrink-0 items-center justify-between pl-2">
      <NebulaLogo className="max-sm:h-11" />
      <IconAction
        ref={toggleRef}
        label={resources.shell.togglePanel.left}
        shortcut={shortcut}
        pressed
        onClick={onToggle}
      >
        <PanelLeftIcon />
      </IconAction>
    </div>
  );
};
