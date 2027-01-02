import { useCallback, useRef } from 'react';
import { cn } from '@/shared/utils/cn';
import { AccountFooter } from '@/shared/components/layout/AccountFooter';
import { Inspector } from '@/modules/inspector/components/Inspector';
import { SessionsList } from '@/modules/sessions/components/SessionsList';
import { CommandPalette } from '@/modules/commandPalette/components/CommandPalette';
import { useDefaultPaletteActions } from '@/modules/commandPalette/hooks/useDefaultPaletteActions';
import { useAdminPaletteActions } from '@/modules/admin/shared/hooks/useAdminPaletteActions';
import { useIsNewChat } from '@/modules/chat/hooks/session/useIsNewChat';
import { useChatPaletteActions } from '@/modules/chat/hooks/session/useChatPaletteActions';
import { useSessionPaletteActions } from '@/modules/sessions/hooks/useSessionPaletteActions';
import { SettingsDialog } from '@/modules/settings/components/dialog/SettingsDialog';
import { useSettingsPaletteActions } from '@/modules/settings/hooks/useSettingsPaletteActions';
import { AppHeader } from '@/shared/components/layout/AppHeader';
import { MobileHeader } from '@/shared/components/layout/MobileHeader';
import { LeftPanel } from '@/shared/components/layout/LeftPanel';
import { RightPanel } from '@/shared/components/layout/RightPanel';
import { PanelTop } from '@/shared/components/layout/PanelTop';
import { ShellSheets } from '@/shared/components/layout/ShellSheets';
import { useSearchStore } from '@/shared/stores/search';
import { SHORTCUTS } from '@/shared/config/shortcuts';
import { useEscape } from '@/shared/hooks/useEscape';
import { useShellPanels } from '@/shared/hooks/useShellPanels';
import { useShortcut } from '@/shared/hooks/useShortcut';
import { useViewportHeight } from '@/shared/hooks/useViewportHeight';
import type { AppShellProps } from '@/shared/types/types';

const LAYOUT = {
  desktop: { Header: AppHeader, shell: 'bg-canvas p-2.5', page: 'rounded-xl shadow-sheet' },
  small: { Header: MobileHeader, shell: 'bg-panel', page: '' },
};

const sessionsPanel = (onNavigate?: () => void) => <SessionsList onNavigate={onNavigate} />;
const inspectorPanel = (onClose: () => void) => <Inspector onClose={onClose} />;

export const AppShell = ({
  children,
  renderLeftPanel = sessionsPanel,
  renderRightPanel = inspectorPanel,
  hideRightPanel = false,
}: AppShellProps) => {
  const { isDesktop, leftOpen, rightOpen, rightFloats, toggleLeft, toggleRight } = useShellPanels({
    isNewChat: useIsNewChat(),
    hideRight: hideRightPanel,
  });
  const openSearch = useSearchStore((state) => state.open);
  const viewportHeight = useViewportHeight();
  const rightToggle = useRef<HTMLButtonElement>(null);
  const movesLeftFocus = useRef(false);

  // The left toggle lives in the panel or in the header, so a click hands the focus from one to the other.
  const leftToggleRef = useCallback((toggle: HTMLButtonElement | null) => {
    if (!toggle || !movesLeftFocus.current) return;
    movesLeftFocus.current = false;
    toggle.focus();
  }, []);
  const clickLeftToggle = () => {
    movesLeftFocus.current = true;
    toggleLeft();
  };
  const closeRight = () => {
    toggleRight();
    rightToggle.current?.focus();
  };
  const { Header, shell, page } = isDesktop ? LAYOUT.desktop : LAYOUT.small;

  useShortcut(SHORTCUTS.toggleLeftPanel, toggleLeft);
  useShortcut(SHORTCUTS.toggleRightPanel, toggleRight);
  useShortcut(SHORTCUTS.search, openSearch);
  useEscape(rightOpen && rightFloats, closeRight);
  useSessionPaletteActions();
  useChatPaletteActions();
  useDefaultPaletteActions();
  useSettingsPaletteActions();
  useAdminPaletteActions();

  return (
    <div
      className={cn('app-shell relative flex text-foreground', shell)}
      style={{ height: viewportHeight }}
    >
      <CommandPalette />
      <SettingsDialog />
      {isDesktop && (
        <LeftPanel open={leftOpen}>
          <PanelTop onToggle={clickLeftToggle} toggleRef={leftToggleRef} />
          {renderLeftPanel()}
          <AccountFooter />
        </LeftPanel>
      )}
      <main className={cn('flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-panel', page)}>
        <Header
          leftOpen={leftOpen}
          rightOpen={rightOpen}
          onToggleLeft={clickLeftToggle}
          onToggleRight={toggleRight}
          onOpenSearch={openSearch}
          hideRightToggle={hideRightPanel}
          leftToggleRef={leftToggleRef}
          rightToggleRef={rightToggle}
        />
        {children}
      </main>
      {isDesktop && (
        <RightPanel open={rightOpen} floats={rightFloats}>
          {renderRightPanel(closeRight)}
        </RightPanel>
      )}
      {!isDesktop && (
        <ShellSheets
          leftOpen={leftOpen}
          rightOpen={rightOpen}
          renderLeftPanel={renderLeftPanel}
          renderRightPanel={renderRightPanel}
        />
      )}
    </div>
  );
};
