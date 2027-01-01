import type { QueryClient, QueryFilters } from '@tanstack/react-query';
import type { LiveEvent } from '@nebula-chat/contracts';
import { getListMessagesQueryKey } from '@/libs/api/generated/messages/messages';
import { getListOwnKeysQueryKey } from '@/libs/api/generated/own-keys/own-keys';
import {
  getGetSessionQueryKey,
  getListSessionsInfiniteQueryKey,
  getListSessionsQueryKey,
} from '@/libs/api/generated/sessions/sessions';
import { UNFINISHED_RUNS } from '@/modules/chat/streaming/invalidations';

const SESSION_LISTS: QueryFilters[] = [
  { queryKey: getListSessionsQueryKey() },
  { queryKey: getListSessionsInfiniteQueryKey() },
];
// Orval's Session key is its URL path with the id on the end, so every one starts with the id-less path.
const [SESSION_PATH] = getGetSessionQueryKey('');

/** The queries one event makes stale. */
const changedBy = (event: LiveEvent): QueryFilters[] => {
  switch (event.type) {
    case 'session.changed':
      return [...SESSION_LISTS, { queryKey: getGetSessionQueryKey(event.sessionId) }];
    case 'reply.changed':
      // The Messages too: a joined reply streams in under a prompt only they hold.
      return [
        ...SESSION_LISTS,
        { queryKey: getGetSessionQueryKey(event.sessionId) },
        { queryKey: getListMessagesQueryKey({ sessionId: event.sessionId }) },
        UNFINISHED_RUNS,
      ];
    case 'ownKey.changed':
      return [{ queryKey: getListOwnKeysQueryKey() }];
  }
};

/** Every query each event keeps fresh. */
const KEPT_FRESH: Record<LiveEvent['type'], QueryFilters[]> = {
  'session.changed': [
    ...SESSION_LISTS,
    { predicate: ({ queryKey }) => String(queryKey[0]).startsWith(SESSION_PATH) },
  ],
  // The Session and the lists are named above.
  'reply.changed': [{ queryKey: getListMessagesQueryKey() }, UNFINISHED_RUNS],
  'ownKey.changed': [{ queryKey: getListOwnKeysQueryKey() }],
};

/** Refetches what one event says has changed. */
export const invalidateChanged = (queryClient: QueryClient, event: LiveEvent) => {
  for (const filters of changedBy(event)) {
    void queryClient.invalidateQueries(filters);
  }
};

/** Refetches every query the Live channel keeps fresh: events sent while it was down are lost (ADR-0040). */
export const resync = (queryClient: QueryClient) => {
  for (const filters of Object.values(KEPT_FRESH).flat()) {
    void queryClient.invalidateQueries(filters);
  }
};
