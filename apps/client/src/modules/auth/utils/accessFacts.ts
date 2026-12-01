import { ADMIN_ROLE } from '@nebula-chat/contracts';
import type {
  AccessFacts,
  AdminRequirement,
  SessionPluginFields,
  UserPluginFields,
} from '@/modules/auth/types/types';

type SessionData = { user: object; session: object } | null | undefined;

type AccessUser = UserPluginFields & { isAnonymous?: boolean | null; emailVerified?: boolean };

/** The one place the plugin fields are read off a better-auth session. */
export const accessFacts = (data: SessionData): AccessFacts => {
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

/** The server's line for acting as an Admin: a verified email, 2FA on, and passed on this sign-in. */
export const adminRequirement = (facts: AccessFacts): AdminRequirement | null => {
  if (!facts.isAdmin || !facts.emailVerified) return 'admin';
  if (!facts.hasTwoFactor) return 'twoFactor';
  if (!facts.isTwoFactorVerified) return 'verifySignIn';
  return null;
};
