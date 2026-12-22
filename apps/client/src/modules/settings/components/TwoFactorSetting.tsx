import { TwoFactorBackupStep } from '@/modules/settings/components/TwoFactorBackupStep';
import { TwoFactorConfirmStep } from '@/modules/settings/components/TwoFactorConfirmStep';
import { TwoFactorIdleStep } from '@/modules/settings/components/TwoFactorIdleStep';
import { TwoFactorPasswordStep } from '@/modules/settings/components/TwoFactorPasswordStep';
import { TwoFactorVerifyStep } from '@/modules/settings/components/TwoFactorVerifyStep';
import { TwoFactorScanStep } from '@/modules/settings/components/TwoFactorScanStep';
import { useHasPassword } from '@/modules/settings/hooks/useHasPassword';
import { useTwoFactorSetupStore } from '@/modules/settings/stores/useTwoFactorSetupStore';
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
        return <TwoFactorPasswordStep />;
      case 'scan':
        return <TwoFactorScanStep totpURI={step.totpURI} backupCodes={step.backupCodes} />;
      case 'backup':
        return <TwoFactorBackupStep backupCodes={step.backupCodes} />;
      case 'verify':
        return <TwoFactorVerifyStep />;
      case 'disable':
      case 'regenerate':
        return <TwoFactorConfirmStep action={step.name} />;
      case 'idle':
        return <TwoFactorIdleStep hasPassword={hasPassword} />;
    }
  };

  return (
    <div ref={dropOnLeave} className="contents">
      {renderStep()}
    </div>
  );
};
