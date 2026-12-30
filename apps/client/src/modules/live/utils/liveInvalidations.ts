import type { QueryClient } from '@tanstack/react-query';
import type { LiveEvent } from '@nebula-chat/contracts';
import {
  getGetSessionQueryKey,
  getListSessionsInfiniteQueryKey,
  getListSessionsQueryKey,
} from '@/libs/api/generated/sessions/sessions';
import type { LiveQueries } from '@/modules/live/types/types';

const SESSION_LISTS = [getListSessionsQueryKey(), getListSessionsInfiniteQueryKey()];
// Orval's Session key is its URL path with the id on the end, so every one starts with the id-less path.
const [SESSION_PATH] = getGetSessionQueryKey('');

// The one map of what the Live channel keeps fresh: a new event is a new entry.
const LIVE_QUERIES: LiveQueries = {
  'session.changed': {
    changedBy: ({ sessionId }) => [...SESSION_LISTS, getGetSessionQueryKey(sessionId)],
    all: [
      ...SESSION_LISTS.map((queryKey) => ({ queryKey })),
      { predicate: ({ queryKey }) => String(queryKey[0]).startsWith(SESSION_PATH) },
    ],
  },
};

/** Refetches what one event says has changed. */
export const invalidateChanged = (queryClient: QueryClient, event: LiveEvent) => {
  for (const queryKey of LIVE_QUERIES[event.type].changedBy(event)) {
    void queryClient.invalidateQueries({ queryKey });
  }
};

/** Refetches every query the Live channel keeps fresh: events sent while it was down are lost (ADR-0040). */
export const resync = (queryClient: QueryClient) => {
  for (const filters of Object.values(LIVE_QUERIES).flatMap(({ all }) => all)) {
    void queryClient.invalidateQueries(filters);
  }
};
