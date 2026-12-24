import { MoonIcon, PanelRightIcon, SunIcon } from 'lucide-react';
import { resources } from '@/resources';
import { ClosedPanelActions } from '@/shared/components/layout/ClosedPanelActions';
import { HeaderTitle } from '@/shared/components/layout/HeaderTitle';
import { IconAction } from '@/shared/components/layout/IconAction';
import { SHORTCUTS } from '@/shared/config/shortcuts';
import { useShortcutLabel } from '@/shared/hooks/useShortcutLabel';
import { useThemeMode } from '@/shared/hooks/useThemeMode';
import { useHeaderSlotStore } from '@/shared/stores/useHeaderSlotStore';
import type { AppHeaderProps } from '@/shared/types/types';
import { cn } from '@/shared/utils/cn';

/** The sheet's own header on desktop: the page's title, then the right panel and colour mode toggles. */
export const AppHeader = ({
  leftOpen,
  rightOpen,
  onToggleLeft,
  onToggleRight,
  onOpenSearch,
  hideRightToggle = false,
  leftToggleRef,
  rightToggleRef,
}: AppHeaderProps) => {
  const rightShortcut = useShortcutLabel(SHORTCUTS.toggleRightPanel);
  const themeShortcut = useShortcutLabel(SHORTCUTS.toggleTheme);
  const { themeMode, toggleThemeMode } = useThemeMode();
  const setSlot = useHeaderSlotStore((state) => state.setSlot);

  return (
    <header
      className={cn('flex h-[52px] shrink-0 items-center gap-2 pr-3.5', leftOpen ? 'pl-6' : 'pl-3')}
    >
      {!leftOpen && (
        <ClosedPanelActions
          onOpenPanel={onToggleLeft}
          onOpenSearch={onOpenSearch}
          toggleRef={leftToggleRef}
        />
      )}
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <HeaderTitle />
        <div ref={setSlot} className="contents" />
      </div>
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
      <IconAction
        label={resources.shell.toggleThemeMode}
        shortcut={themeShortcut}
        onClick={toggleThemeMode}
      >
        {themeMode === 'dark' ? <SunIcon /> : <MoonIcon />}
      </IconAction>
    </header>
  );
};
