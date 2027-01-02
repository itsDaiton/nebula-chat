import { BannedNotice } from '@/modules/auth/components/session/BannedNotice';
import { DeletionPrompt } from '@/modules/auth/components/session/DeletionPrompt';
import { TwoFactorChallenge } from '@/modules/auth/components/twoFactor/TwoFactorChallenge';
import type { AuthOutcomeProps } from '@/modules/auth/types/types';

/** What the auth card shows once a sign-in stops short of a session. */
export const AuthOutcome = ({ outcome }: AuthOutcomeProps) => {
  switch (outcome.kind) {
    case 'twoFactor':
      return <TwoFactorChallenge canTrustDevice={outcome.canTrustDevice} />;
    case 'pendingDeletion':
      return <DeletionPrompt {...outcome} />;
    case 'banned':
      return <BannedNotice {...outcome} />;
  }
};
