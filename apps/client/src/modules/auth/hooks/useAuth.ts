import { authClient } from '@/libs/auth/client';
import { accessFacts, adminRequirement, isMetered } from '@/modules/auth/utils/accessFacts';

/** The current session, read from better-auth's own session store. */
export const useAuth = () => {
  const { data, isPending } = authClient.useSession();
  const user = data?.user ?? null;
  const facts = accessFacts(data);

  return {
    session: data,
    user,
    isPending,
    ...facts,
    adminRequirement: adminRequirement(facts),
    isMetered: isMetered(facts),
    // Verification is not required to sign in, so a Registered user may still owe it.
    needsEmailVerification: facts.isRegistered && !facts.emailVerified,
  };
};
