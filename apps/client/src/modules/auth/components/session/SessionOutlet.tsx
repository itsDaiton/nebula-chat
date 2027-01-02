import { useQuery } from '@tanstack/react-query';
import { Outlet } from '@tanstack/react-router';
import { SessionError } from '@/modules/auth/components/session/SessionError';
import { SessionPending } from '@/modules/auth/components/session/SessionPending';
import { sessionBootstrapOptions } from '@/modules/auth/utils/session/bootstrap';

// Holds the app back after a sign-out, which leaves the session stale until a Guest is re-minted. With no session yet
// (a page load), the guard has let only the chat in: it renders for a User it does not know yet.
export const SessionOutlet = () => {
  const { data, isStale, isError } = useQuery(sessionBootstrapOptions);

  if (data === undefined || !isStale) return <Outlet />;
  return isError ? <SessionError /> : <SessionPending />;
};
