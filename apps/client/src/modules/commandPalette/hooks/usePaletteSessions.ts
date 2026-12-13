import type { SessionSearchResult } from '@/libs/api/generated/model/sessionSearchResult';
import { useSearchSessions } from '@/libs/api/generated/sessions/sessions';
import { useCommandPaletteStore } from '@/modules/commandPalette/stores/useCommandPaletteStore';
import { useSessionList } from '@/modules/sessions/hooks/useSessionList';

const RECENT_COUNT = 5;

/** Recent Sessions while nothing is typed; otherwise the API's search results for the debounced text. */
export const usePaletteSessions = (): SessionSearchResult[] => {
  const { query, debouncedQuery } = useCommandPaletteStore();
  const { sessions: recent } = useSessionList();
  const text = debouncedQuery.trim();
  const { data: found = [] } = useSearchSessions(
    { q: text },
    { query: { enabled: Boolean(text) } },
  );

  if (!query.trim()) return recent.slice(0, RECENT_COUNT);
  // Until the debounce settles, the previous results would answer the wrong text.
  return query.trim() === text ? found : [];
};
