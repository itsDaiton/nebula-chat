import { AppError } from '@nebula-chat/errors';
import { authClient } from '@/libs/auth/client';
import { resources } from '@/resources';

// `Unavailable` when nothing answered, or only a proxy did: the API may still be waking up.
// Only the chat shows this message; every other page has `SessionError`.
const sessionFailure = (cause: unknown, status = 503) =>
  new AppError(status < 502 ? 'Internal' : 'Unavailable', resources.auth.chatSessionFailed, {
    cause,
  });

const unanswered = (error: unknown) => {
  throw sessionFailure(error);
};

/** Resolves once a session exists, minting a Guest when there is none (the server never does). */
export const ensureSession = async (): Promise<void> => {
  // Straight to the network: every other request waits at the session gate for these two.
  const direct = { customFetchImpl: fetch };
  const current = await authClient.getSession({ fetchOptions: direct }).catch(unanswered);
  if (current.error) throw sessionFailure(current.error, current.error.status);

  // `useAuth` learns this now: its own read is held, and until then it would still name a User who signed out.
  const store = authClient.$store.atoms.session;
  const { data } = current;
  store?.set({ ...store.get(), data, error: null, isPending: data === null });
  if (data) return;

  // A held read follows the new Guest by itself; only without one does the store need the signal to read again.
  const held = store?.get() as { isRefetching: boolean } | undefined;
  const guest = await authClient.signIn
    .anonymous({ fetchOptions: { ...direct, disableSignal: held?.isRefetching } })
    .catch(unanswered);
  if (guest.error) throw sessionFailure(guest.error, guest.error.status);
};
