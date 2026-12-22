import { cn } from '@/shared/utils/cn';
import { AccountFooter } from '@/shared/components/layout/AccountFooter';
import { Inspector } from '@/modules/inspector/components/Inspector';
import { SessionsList } from '@/modules/sessions/components/SessionsList';
import { CommandPalette } from '@/modules/commandPalette/components/CommandPalette';
import { useDefaultPaletteActions } from '@/modules/commandPalette/hooks/useDefaultPaletteActions';
import { useAdminPaletteActions } from '@/modules/admin/shared/hooks/useAdminPaletteActions';
import { useChatPaletteActions } from '@/modules/chat/hooks/useChatPaletteActions';
import { useSessionPaletteActions } from '@/modules/sessions/hooks/useSessionPaletteActions';
import { SettingsDialog } from '@/modules/settings/components/SettingsDialog';
import { useSettingsPaletteActions } from '@/modules/settings/hooks/useSettingsPaletteActions';
import { resources } from '@/resources';
import { AppHeader } from '@/shared/components/layout/AppHeader';
import { ShellSheets } from '@/shared/components/layout/ShellSheets';
import { useSearchStore } from '@/shared/stores/useSearchStore';
import { SHORTCUTS } from '@/shared/config/shortcuts';
import { useShellPanels } from '@/shared/hooks/useShellPanels';
import { useShortcut } from '@/shared/hooks/useShortcut';
import { useViewportHeight } from '@/shared/hooks/useViewportHeight';
import type { AppShellProps } from '@/shared/types/types';

const panel = 'flex min-h-0 flex-col overflow-hidden rounded-xl border border-border bg-panel';

const sessionsPanel = (onNavigate?: () => void) => <SessionsList onNavigate={onNavigate} />;
const inspectorPanel = (onClose: () => void) => <Inspector onClose={onClose} />;

export const AppShell = ({
  children,
  renderLeftPanel = sessionsPanel,
  renderRightPanel = inspectorPanel,
  hideRightPanel,
}: AppShellProps) => {
  const { isDesktop, leftOpen, rightOpen, toggleLeft, toggleRight } =
    useShellPanels(hideRightPanel);
  const openSearch = useSearchStore((state) => state.open);
  const viewportHeight = useViewportHeight();

  useShortcut(SHORTCUTS.toggleLeftPanel, toggleLeft);
  useShortcut(SHORTCUTS.toggleRightPanel, toggleRight);
  useShortcut(SHORTCUTS.search, openSearch);
  useSessionPaletteActions();
  useChatPaletteActions();
  useDefaultPaletteActions();
  useSettingsPaletteActions();
  useAdminPaletteActions();

  return (
    <div
      className={cn(
        'app-shell flex flex-col bg-canvas text-foreground',
        isDesktop && 'px-2.5 pb-2.5',
      )}
      style={{ height: viewportHeight }}
    >
      <AppHeader
        isDesktop={isDesktop}
        leftOpen={leftOpen}
        rightOpen={rightOpen}
        onToggleLeft={toggleLeft}
        onToggleRight={toggleRight}
        onOpenSearch={openSearch}
        hideRightToggle={hideRightPanel}
      />
      <CommandPalette />
      <SettingsDialog />
      <div className="flex min-h-0 flex-1 gap-2.5">
        {isDesktop && leftOpen && (
          <aside className={`${panel} w-[270px] shrink-0 2xl:w-[320px]`}>
            {renderLeftPanel()}
            <AccountFooter />
          </aside>
        )}
        <main
          className={cn(panel, 'min-w-0 flex-1', !isDesktop && 'rounded-none border-0 bg-canvas')}
        >
          {children}
        </main>
        {isDesktop && rightOpen && (
          <aside
            aria-label={resources.shell.inspector}
            className={`${panel} w-[300px] shrink-0 2xl:w-[360px]`}
          >
            {renderRightPanel(toggleRight)}
          </aside>
        )}
      </div>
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
