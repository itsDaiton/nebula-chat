import { BackupStep } from '@/modules/settings/components/twoFactor/BackupStep';
import { ConfirmStep } from '@/modules/settings/components/twoFactor/ConfirmStep';
import { IdleStep } from '@/modules/settings/components/twoFactor/IdleStep';
import { PasswordStep } from '@/modules/settings/components/twoFactor/PasswordStep';
import { VerifyStep } from '@/modules/settings/components/twoFactor/VerifyStep';
import { ScanStep } from '@/modules/settings/components/twoFactor/ScanStep';
import { useHasPassword } from '@/modules/settings/hooks/useHasPassword';
import { useTwoFactorSetupStore } from '@/modules/settings/stores/twoFactor';
import { useOnUnmount } from '@/shared/hooks/useOnUnmount';

/** Two-factor authentication, the setup steps inline: password, scan and confirm, then the backup codes. */
export const TwoFactorSetting = () => {
  const { data: hasPassword } = useHasPassword();
  const { step, reset } = useTwoFactorSetupStore();
  // The setup, its URI and its backup codes are dropped when Settings leaves this section.
  const dropOnLeave = useOnUnmount(reset);

  const renderStep = () => {
    switch (step.name) {
      case 'password':
        return <PasswordStep />;
      case 'scan':
        return <ScanStep totpURI={step.totpURI} backupCodes={step.backupCodes} />;
      case 'backup':
        return <BackupStep backupCodes={step.backupCodes} />;
      case 'verify':
        return <VerifyStep />;
      case 'disable':
      case 'regenerate':
        return <ConfirmStep action={step.name} />;
      case 'idle':
        return <IdleStep hasPassword={hasPassword} />;
    }
  };

  return <div ref={dropOnLeave}>{renderStep()}</div>;
};
