import { SearchIcon } from 'lucide-react';
import { useRef } from 'react';
import { useAuth } from '@/modules/auth/hooks/useAuth';
import { SettingsNav } from '@/modules/settings/components/SettingsNav';
import { SettingsSearchResults } from '@/modules/settings/components/SettingsSearchResults';
import { SettingsSectionContent } from '@/modules/settings/components/SettingsSectionContent';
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
  const { isRegistered, isPending } = useAuth();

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
        overlayClassName="bg-black/40 supports-backdrop-filter:backdrop-blur-none"
        className="app-shell h-[640px] max-h-[calc(100dvh-2rem)] gap-0 overflow-hidden p-0 sm:max-w-[900px] md:grid md:grid-cols-[220px_1fr] md:grid-rows-1"
      >
        <div className="flex min-h-0 min-w-0 flex-col gap-2 border-b border-border p-3 md:border-r md:border-b-0 md:p-4">
          <DialogTitle className="px-2 pt-1 pb-2 text-lg font-semibold">
            {resources.settings.title}
          </DialogTitle>
          <DialogDescription className="sr-only">{resources.settings.nav}</DialogDescription>
          <div className="relative">
            <SearchIcon
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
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
              className="pl-8"
            />
          </div>
          {query.trim() ? (
            <SettingsSearchResults results={results} sections={sections} onPick={pick} />
          ) : (
            <SettingsNav
              sections={sections}
              activeId={active?.id}
              activeRef={activeNav}
              onPick={selectSection}
            />
          )}
        </div>
        <div className="flex min-h-0 min-w-0 flex-col">
          <h2 className="shrink-0 border-b border-border px-5 py-4 text-lg font-semibold">
            {active?.label}
          </h2>
          <div className="min-h-0 flex-1 overflow-y-auto p-5">
            {active && <SettingsSectionContent section={active.id} />}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
