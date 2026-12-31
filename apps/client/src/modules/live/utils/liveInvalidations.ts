import type { QueryClient, QueryFilters, QueryKey } from '@tanstack/react-query';
import type { LiveEvent } from '@nebula-chat/contracts';
import { getListOwnKeysQueryKey } from '@/libs/api/generated/own-keys/own-keys';
import {
  getGetSessionQueryKey,
  getListSessionsInfiniteQueryKey,
  getListSessionsQueryKey,
} from '@/libs/api/generated/sessions/sessions';

const SESSION_LISTS = [getListSessionsQueryKey(), getListSessionsInfiniteQueryKey()];
// Orval's Session key is its URL path with the id on the end, so every one starts with the id-less path.
const [SESSION_PATH] = getGetSessionQueryKey('');

/** The queries one event makes stale. */
const changedBy = (event: LiveEvent): QueryKey[] => {
  switch (event.type) {
    case 'session.changed':
      return [...SESSION_LISTS, getGetSessionQueryKey(event.sessionId)];
    case 'ownKey.changed':
      return [getListOwnKeysQueryKey()];
  }
};

/** Every query each event keeps fresh. */
const KEPT_FRESH: Record<LiveEvent['type'], QueryFilters[]> = {
  'session.changed': [
    ...SESSION_LISTS.map((queryKey) => ({ queryKey })),
    { predicate: ({ queryKey }) => String(queryKey[0]).startsWith(SESSION_PATH) },
  ],
  'ownKey.changed': [{ queryKey: getListOwnKeysQueryKey() }],
};

/** Refetches what one event says has changed. */
export const invalidateChanged = (queryClient: QueryClient, event: LiveEvent) => {
  for (const queryKey of changedBy(event)) {
    void queryClient.invalidateQueries({ queryKey });
  }
};

/** Refetches every query the Live channel keeps fresh: events sent while it was down are lost (ADR-0040). */
export const resync = (queryClient: QueryClient) => {
  for (const filters of Object.values(KEPT_FRESH).flat()) {
    void queryClient.invalidateQueries(filters);
  }
};
