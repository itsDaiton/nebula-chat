import { isBannedNow } from '@server/modules/admin/users/users.status';

type Candidate = {
  isAnonymous: boolean | null;
  emailVerified: boolean;
  banned: boolean;
  banExpires: Date | null;
  role: string;
};

export type AdminBlock = 'guest' | 'unverified' | 'banned' | 'alreadyAdmin';

// Why a User cannot be made an Admin, or `undefined`; the Operator and the Admin each word it in their own error.
export const adminBlock = (user: Candidate): AdminBlock | undefined => {
  if (user.isAnonymous) {
    return 'guest';
  }
  if (!user.emailVerified) {
    return 'unverified';
  }
  if (isBannedNow(user)) {
    return 'banned';
  }
  if (user.role === 'admin') {
    return 'alreadyAdmin';
  }
  return undefined;
};
