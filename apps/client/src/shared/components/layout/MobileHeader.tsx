import { MenuIcon, PanelRightIcon, SearchIcon } from 'lucide-react';
import { resources } from '@/resources';
import { NebulaLogo } from '@/shared/components/brand/NebulaLogo';
import { HeaderTitle } from '@/shared/components/layout/HeaderTitle';
import { IconAction } from '@/shared/components/layout/IconAction';
import { SHORTCUTS } from '@/shared/config/shortcuts';
import { useShortcutLabel } from '@/shared/hooks/useShortcutLabel';
import type { AppHeaderProps } from '@/shared/types/types';

/** The header below the desktop breakpoint, where both side panels open over the page. */
export const MobileHeader = ({
  leftOpen,
  rightOpen,
  onToggleLeft,
  onToggleRight,
  onOpenSearch,
  hideRightToggle = false,
  rightToggleRef,
}: AppHeaderProps) => {
  const leftShortcut = useShortcutLabel(SHORTCUTS.toggleLeftPanel);
  const rightShortcut = useShortcutLabel(SHORTCUTS.toggleRightPanel);
  const searchShortcut = useShortcutLabel(SHORTCUTS.search);

  return (
    <header className="flex h-14 shrink-0 items-center gap-0.5 px-1.5">
      <IconAction
        label={resources.shell.menu}
        shortcut={leftShortcut}
        pressed={leftOpen}
        onClick={onToggleLeft}
      >
        <MenuIcon />
      </IconAction>
      <NebulaLogo
        markOnly
        className="shrink-0 justify-center pr-0 max-sm:h-11 max-sm:-mx-1 max-sm:min-w-11 sm:px-2"
      />
      <div className="flex min-w-0 flex-1 items-center">
        <HeaderTitle />
      </div>
      <IconAction label={resources.shell.search} shortcut={searchShortcut} onClick={onOpenSearch}>
        <SearchIcon />
      </IconAction>
      {!hideRightToggle && (
        <IconAction
          ref={rightToggleRef}
          label={resources.shell.togglePanel.right}
          shortcut={rightShortcut}
          pressed={rightOpen}
          onClick={onToggleRight}
        >
          <PanelRightIcon />
        </IconAction>
      )}
    </header>
  );
};
