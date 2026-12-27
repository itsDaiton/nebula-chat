import { SearchIcon } from 'lucide-react';
import { useCallback, useRef } from 'react';
import { useAuth } from '@/modules/auth/hooks/useAuth';
import { SettingsNav } from '@/modules/settings/components/SettingsNav';
import { SettingsSearchResults } from '@/modules/settings/components/SettingsSearchResults';
import { SettingsSectionContent } from '@/modules/settings/components/SettingsSectionContent';
import { useSettingsPreload } from '@/modules/settings/hooks/useSettingsPreload';
import type { SettingsSectionId } from '@/modules/settings/types/types';
import { useSettingsDialogStore } from '@/modules/settings/stores/useSettingsDialogStore';
import { searchSettings } from '@/modules/settings/utils/searchSettings';
import { SETTINGS_SECTIONS } from '@/modules/settings/utils/settingsSections';
import { resources } from '@/resources';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/shared/components/ui/dialog';
import { Input } from '@/shared/components/ui/input';

/** Settings as a modal over the app: the sections on the left, the active one on the right. */
export const SettingsDialog = () => {
  const { isOpen, section, query, closeSettings, selectSection, changeQuery } =
    useSettingsDialogStore();
  const activeNav = useRef<HTMLButtonElement>(null);
  // On a phone the sections scroll sideways, so whichever way one is opened it is brought into view.
  const showActive = useCallback((node: HTMLButtonElement | null) => {
    activeNav.current = node;
    node?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, []);
  const { isRegistered, isPending } = useAuth();
  useSettingsPreload(isOpen);

  const sections = SETTINGS_SECTIONS.filter(({ guest }) => isRegistered || guest);
  const active = sections.find(({ id }) => id === section) ?? sections[0];

  const results = searchSettings(sections, query);

  const pick = (id: SettingsSectionId) => {
    selectSection(id);
    changeQuery('');
  };

  return (
    // Held until the session resolves: before that only the Guest sections exist, and initial focus would land on the first of them.
    <Dialog open={isOpen && !isPending} onOpenChange={(open) => !open && closeSettings()}>
      <DialogContent
        showCloseButton
        // Not the search box: focus lands on the current section so the keyboard opens on the nav.
        initialFocus={activeNav}
        className="app-shell flex h-dvh max-w-none flex-col gap-0 overflow-hidden rounded-none p-0 sm:max-w-[min(900px,calc(100%-2rem))] md:grid sm:h-[640px] sm:max-h-[calc(100dvh-2rem)] md:grid-cols-[220px_minmax(0,1fr)] md:grid-rows-1 sm:rounded-xl [&>[data-slot=dialog-close]]:text-muted-foreground max-sm:[&>[data-slot=dialog-close]]:top-1.5 max-sm:[&>[data-slot=dialog-close]]:right-1.5"
      >
        <div className="flex min-h-0 min-w-0 flex-col gap-3 px-4 pt-14 pb-3 md:bg-raised md:px-2.5 md:pt-3.5 md:dark:bg-panel">
          <DialogTitle className="px-2 pt-1 pb-0.5 text-lg font-semibold max-md:sr-only">
            {resources.settings.title}
          </DialogTitle>
          <DialogDescription className="sr-only">{resources.settings.nav}</DialogDescription>
          <div className="relative shrink-0">
            <SearchIcon
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              type="search"
              value={query}
              onChange={(event) => changeQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && results[0]) pick(results[0].section);
              }}
              aria-label={resources.settings.search.label}
              placeholder={resources.settings.search.placeholder}
              className="pl-8 max-md:min-h-11 md:h-8 md:bg-hover"
            />
          </div>
          {query.trim() ? (
            <SettingsSearchResults results={results} sections={sections} onPick={pick} />
          ) : (
            <SettingsNav
              sections={sections}
              activeId={active?.id}
              activeRef={showActive}
              onPick={selectSection}
            />
          )}
        </div>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          {/* On a phone the open section heads the dialog, above the search box and the sections. */}
          <h2 className="flex h-14 shrink-0 items-center px-4 text-base font-medium max-md:absolute max-md:top-0 md:px-6 md:text-lg md:font-semibold">
            {active?.label}
          </h2>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 pt-1 pb-6 md:px-6">
            {active && <SettingsSectionContent section={active.id} />}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
