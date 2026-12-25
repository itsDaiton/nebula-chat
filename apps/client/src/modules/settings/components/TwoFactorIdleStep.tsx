import { useAuth } from '@/modules/auth/hooks/useAuth';
import { SettingsRow } from '@/modules/settings/components/SettingsRow';
import { useTwoFactorSetupStore } from '@/modules/settings/stores/useTwoFactorSetupStore';
import type { TwoFactorIdleStepProps } from '@/modules/settings/types/types';
import { resources } from '@/resources';
import { Button } from '@/shared/components/ui/button';

const { twoFactor } = resources.settings.security;

/** Two-factor authentication with no setup step open: what is on, and the buttons that open one. */
export const TwoFactorIdleStep = ({ hasPassword }: TwoFactorIdleStepProps) => {
  const { hasTwoFactor, isAdmin, isTwoFactorVerified } = useAuth();
  const { goToStep } = useTwoFactorSetupStore();

  if (hasTwoFactor) {
    return (
      <SettingsRow label={twoFactor.label} description={twoFactor.on}>
        <div className="flex flex-wrap gap-2">
          {isAdmin && !isTwoFactorVerified && (
            <Button size="sm" onClick={() => goToStep({ name: 'verify' })}>
              {twoFactor.verifySignIn}
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={() => goToStep({ name: 'regenerate' })}>
            {twoFactor.regenerate}
          </Button>
          <Button variant="destructive" size="sm" onClick={() => goToStep({ name: 'disable' })}>
            {twoFactor.turnOff}
          </Button>
        </div>
      </SettingsRow>
    );
  }

  // Without a password there is nothing to confirm with, and better-auth's two-factor needs one.
  if (hasPassword === false) {
    return <SettingsRow label={twoFactor.label} description={twoFactor.needsPassword} />;
  }

  return (
    <SettingsRow label={twoFactor.label} description={twoFactor.description}>
      <Button variant="outline" size="sm" onClick={() => goToStep({ name: 'password' })}>
        {twoFactor.turnOn}
      </Button>
    </SettingsRow>
  );
};
