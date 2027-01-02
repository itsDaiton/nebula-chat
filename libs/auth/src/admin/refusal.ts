import { ADMIN_ROLE, AUTH_ERROR_CODES } from '@nebula-chat/contracts';

/** The plugin fields of an auth session's user and session that decide whether it may act as an Admin. */
export type AdminCandidate = {
  user: {
    isAnonymous?: boolean | null;
    emailVerified?: boolean | null;
    banned?: boolean | null;
    role?: string | null;
    twoFactorEnabled?: boolean | null;
  };
  session: { twoFactorVerified?: boolean | null };
};

export type AdminRefusal =
  typeof AUTH_ERROR_CODES.adminRequired | typeof AUTH_ERROR_CODES.twoFactorRequired;

/** Why this auth session may not act as an Admin: the one rule `/api/admin/*` and the CLI device approval share (ADR-0027 §2). */
export const findAdminRefusal = ({ user, session }: AdminCandidate): AdminRefusal | null => {
  if (user.isAnonymous || !user.emailVerified || user.banned || user.role !== ADMIN_ROLE) {
    return AUTH_ERROR_CODES.adminRequired;
  }
  if (!user.twoFactorEnabled || !session.twoFactorVerified) {
    return AUTH_ERROR_CODES.twoFactorRequired;
  }
  return null;
};
