import { MessageSquareIcon } from 'lucide-react';
import { HighlightedText } from '@/modules/commandPalette/components/HighlightedText';
import { usePaletteSessions } from '@/modules/commandPalette/hooks/usePaletteSessions';
import { useCommandPaletteStore } from '@/modules/commandPalette/stores/useCommandPaletteStore';
import type { PaletteSessionsGroupProps } from '@/modules/commandPalette/types/types';
import { resources } from '@/resources';
import { CommandGroup, CommandItem } from '@/shared/components/ui/command';
import { windowAround } from '@/modules/commandPalette/utils/windowAround';
import { groupClass, itemClass } from '@/modules/commandPalette/utils/paletteClasses';
import { cn } from '@/shared/utils/cn';
import { useNow } from '@/shared/hooks/useNow';
import { formatRelativeTime } from '@/shared/utils/format/relativeTime';

/** The palette's Sessions group: recent ones, or the matches for what is typed. */
export const PaletteSessionsGroup = ({ onSelect }: PaletteSessionsGroupProps) => {
  const { query } = useCommandPaletteStore();
  const sessions = usePaletteSessions();
  const now = useNow();

  if (sessions.length === 0) return null;

  return (
    <CommandGroup heading={resources.commandPalette.sessions} className={groupClass}>
      {sessions.map((session) => (
        <CommandItem
          key={session.id}
          value={`session:${session.id}`}
          onSelect={() => onSelect(session.id)}
          className={itemClass}
        >
          <MessageSquareIcon />
          <span className="flex min-w-0 flex-1 items-baseline gap-1.5">
            <span className={cn('truncate', session.snippet ? 'max-w-[50%] shrink-0' : 'min-w-0')}>
              <HighlightedText text={session.title} query={query} />
            </span>
            {session.snippet && (
              <span className="min-w-0 truncate text-faint">
                {'· “'}
                <HighlightedText text={windowAround(session.snippet, query)} query={query} />”
              </span>
            )}
          </span>
          <span className="font-mono text-[11px] text-faint">
            {formatRelativeTime(session.createdAt, now)}
          </span>
        </CommandItem>
      ))}
    </CommandGroup>
  );
};
