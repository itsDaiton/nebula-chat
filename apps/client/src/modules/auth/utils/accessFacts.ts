import { ADMIN_ROLE } from '@nebula-chat/contracts';
import type {
  AccessFacts,
  AccessSessionData,
  AccessUser,
  AdminRequirement,
  SessionPluginFields,
} from '@/modules/auth/types/types';

/** The one place the plugin fields are read off a better-auth session. */
export const accessFacts = (data: AccessSessionData): AccessFacts => {
  const user = (data?.user as AccessUser | undefined) ?? null;
  const session = data?.session as SessionPluginFields | undefined;

  return {
    isGuest: user?.isAnonymous === true,
    isRegistered: user !== null && user.isAnonymous !== true,
    isAdmin: user?.role === ADMIN_ROLE,
    emailVerified: user?.emailVerified === true,
    hasTwoFactor: user?.twoFactorEnabled === true,
    isTwoFactorVerified: session?.twoFactorVerified === true,
  };
};

/** A Metered user (GLOSSARY.md), whom the server holds to a Message allowance and an effort cap: a Guest or an unverified Registered user. */
export const isMetered = ({ isGuest, isRegistered, emailVerified }: AccessFacts): boolean =>
  isGuest || (isRegistered && !emailVerified);

/** The server's line for acting as an Admin: a verified email, 2FA on, and passed on this sign-in. */
export const adminRequirement = (facts: AccessFacts): AdminRequirement | null => {
  if (!facts.isAdmin || !facts.emailVerified) return 'admin';
  if (!facts.hasTwoFactor) return 'twoFactor';
  if (!facts.isTwoFactorVerified) return 'verifySignIn';
  return null;
};
