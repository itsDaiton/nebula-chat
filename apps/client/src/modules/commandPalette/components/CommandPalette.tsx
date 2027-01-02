import { useRef } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { HighlightedText } from '@/shared/components/HighlightedText';
import { PaletteSessionsGroup } from '@/modules/commandPalette/components/PaletteSessionsGroup';
import { usePaletteSessions } from '@/modules/commandPalette/hooks/usePaletteSessions';
import { useCommandPaletteStore } from '@/modules/commandPalette/stores/useCommandPaletteStore';
import { groupClass, itemClass } from '@/modules/commandPalette/utils/paletteClasses';
import { actionRow, sessionRow } from '@/modules/commandPalette/utils/paletteRows';
import { matchesQuery } from '@/modules/commandPalette/utils/matchesQuery';
import { resources } from '@/resources';
import { ShortcutKeys } from '@/shared/components/ShortcutKeys';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
  Command,
} from '@/shared/components/ui/command';
import { KeyHintsFooter } from '@/shared/components/KeyHintsFooter';
import { Kbd } from '@/shared/components/ui/kbd';
import { usePaletteStore } from '@/shared/stores/usePaletteStore';
import { useSearchStore } from '@/shared/stores/useSearchStore';

/** The Ctrl/⌘ K dialog: Sessions found through the API, then every action the modules registered. */
export const CommandPalette = () => {
  const { isOpen: isSearchOpen, close: closeSearch } = useSearchStore();
  const { actions } = usePaletteStore();
  const { query, pickedRow, setQuery, clearQuery, pickRow } = useCommandPaletteStore();
  const sessions = usePaletteSessions();
  const navigate = useNavigate();

  // The element focused when the palette opens; the render that sees the flag flip runs before the dialog takes focus.
  const openerRef = useRef<HTMLElement | null>(null);
  const wasOpen = useRef(false);
  if (isSearchOpen !== wasOpen.current) {
    wasOpen.current = isSearchOpen;
    if (isSearchOpen) openerRef.current = document.activeElement as HTMLElement | null;
  }

  const close = () => {
    closeSearch();
    clearQuery();
  };

  const groups = [...new Set(actions.map((action) => action.group))]
    .map((group) => ({
      group,
      items: actions.filter((action) => action.group === group && matchesQuery(action, query)),
    }))
    .filter(({ items }) => items.length > 0);
  // Sessions arrive after the actions and go above them, so the highlight follows the first row until the User moves it.
  const rows = [
    ...sessions.map(sessionRow),
    ...groups.flatMap(({ items }) => items.map(actionRow)),
  ];
  const firstRow = rows[0] ?? '';

  return (
    <CommandDialog
      open={isSearchOpen}
      onOpenChange={(open) => !open && close()}
      finalFocus={openerRef}
      className="top-24 sm:max-w-[620px]"
    >
      <Command
        shouldFilter={false}
        loop
        value={pickedRow ?? firstRow}
        onValueChange={(row) => pickRow(row === firstRow ? null : row)}
        className="rounded-none p-0"
      >
        <CommandInput
          autoFocus
          value={query}
          onValueChange={setQuery}
          placeholder={resources.commandPalette.placeholder}
          adornment={<Kbd className="max-sm:hidden">{resources.commandPalette.escapeKey}</Kbd>}
        />
        {/* As tall as its results, plus its own padding, so four actions leave no empty box under them. */}
        <CommandList className="h-[calc(var(--cmdk-list-height)+0.75rem)] max-h-[min(30rem,55dvh)] p-1.5 transition-[height]">
          <CommandEmpty className="text-faint">{resources.commandPalette.empty}</CommandEmpty>
          <PaletteSessionsGroup
            sessions={sessions}
            onSelect={(id) => {
              close();
              void navigate({ to: '/s/$id', params: { id } });
            }}
          />
          {groups.map(({ group, items }) => (
            <CommandGroup key={group} heading={group} className={groupClass}>
              {items.map((action) => (
                <CommandItem
                  key={action.id}
                  value={actionRow(action)}
                  onSelect={() => {
                    close();
                    action.perform();
                  }}
                  className={itemClass}
                >
                  {action.icon}
                  <span className="min-w-0 flex-1 truncate">
                    <HighlightedText text={action.label} query={query} />
                  </span>
                  {action.shortcut && (
                    <CommandShortcut className="tracking-normal max-sm:hidden">
                      <ShortcutKeys shortcut={action.shortcut} />
                    </CommandShortcut>
                  )}
                </CommandItem>
              ))}
            </CommandGroup>
          ))}
        </CommandList>
        <KeyHintsFooter
          hints={[
            { keys: ['↑', '↓'], label: resources.commandPalette.navigate },
            { keys: ['↵'], label: resources.commandPalette.open },
            { keys: ['esc'], label: resources.commandPalette.close },
          ]}
        />
      </Command>
    </CommandDialog>
  );
};
