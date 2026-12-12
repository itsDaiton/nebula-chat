import { authClient } from '@/libs/auth/client';

/** Tells better-auth's session store to re-read, so `useAuth` follows a change made outside its own calls. */
export const notifySessionChanged = () => authClient.$store.notify('$sessionSignal');
