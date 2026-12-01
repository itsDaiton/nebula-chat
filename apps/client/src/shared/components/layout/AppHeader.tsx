import {
  MenuIcon,
  MoonIcon,
  PanelLeftIcon,
  PanelRightIcon,
  SearchIcon,
  SunIcon,
} from 'lucide-react';
import { useParams } from '@tanstack/react-router';
import { SessionTitle } from '@/modules/sessions/components/SessionTitle';
import { resources } from '@/resources';
import { NebulaLogo } from '@/shared/components/NebulaLogo';
import { IconAction } from '@/shared/components/layout/IconAction';
import { Button } from '@/shared/components/ui/button';
import { IconButton } from '@/shared/components/ui/icon-button';
import { Kbd } from '@/shared/components/ui/kbd';
import { cn } from '@/shared/utils/cn';
import { SHORTCUTS } from '@/shared/config/shortcuts';
import { useShortcutLabel } from '@/shared/hooks/useShortcutLabel';
import { useSessionDetail } from '@/shared/hooks/useSessionDetail';
import type { AppHeaderProps } from '@/shared/types/types';
import { useThemeMode } from '@/shared/hooks/useThemeMode';

export const AppHeader = ({
  isDesktop,
  leftOpen,
  rightOpen,
  onToggleLeft,
  onToggleRight,
  onOpenSearch,
  hideRightToggle = false,
}: AppHeaderProps) => {
  const leftShortcut = useShortcutLabel(SHORTCUTS.toggleLeftPanel);
  const rightShortcut = useShortcutLabel(SHORTCUTS.toggleRightPanel);
  const searchShortcut = useShortcutLabel(SHORTCUTS.search);
  const themeShortcut = useShortcutLabel(SHORTCUTS.toggleTheme);
  const { themeMode, toggleThemeMode } = useThemeMode();
  const { id } = useParams({ strict: false });
  const { data: session } = useSessionDetail(id);

  return (
    <header
      className={cn(
        'flex h-12 shrink-0 items-center gap-2 px-1',
        !isDesktop && 'border-b border-border px-3',
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-1">
        {isDesktop && <NebulaLogo />}
        <IconAction
          label={isDesktop ? resources.shell.togglePanel.left : resources.shell.menu}
          shortcut={leftShortcut}
          pressed={leftOpen}
          onClick={onToggleLeft}
        >
          {isDesktop ? <PanelLeftIcon /> : <MenuIcon />}
        </IconAction>
        {!isDesktop && <NebulaLogo />}
        {session && (
          <>
            <span aria-hidden className="text-faint">
              /
            </span>
            <SessionTitle sessionId={session.id} title={session.title} />
          </>
        )}
      </div>
      <Button
        variant="outline"
        className="hidden h-[30px] w-[340px] justify-start px-2.5 text-[12.5px] font-normal text-muted-foreground sm:inline-flex"
        onClick={onOpenSearch}
      >
        <SearchIcon />
        {resources.shell.search}
        <Kbd className="ml-auto">{searchShortcut}</Kbd>
      </Button>
      <div className="flex flex-1 items-center justify-end gap-1">
        <IconButton
          variant="ghost"
          size="icon"
          className="sm:hidden"
          label={resources.shell.search}
          side="bottom"
          onClick={onOpenSearch}
        >
          <SearchIcon />
        </IconButton>
        {!hideRightToggle && (
          <IconAction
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
      </div>
    </header>
  );
};
