import { useGetSession } from '@/libs/api/generated/sessions/sessions';

/** The Session read for an id; nothing is fetched while there is no Session open. */
export const useSessionDetail = (sessionId: string | undefined) =>
  useGetSession(sessionId ?? '', { query: { enabled: Boolean(sessionId) } });
