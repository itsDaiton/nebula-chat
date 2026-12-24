import { BackupCodes } from '@/modules/settings/components/BackupCodes';
import { TwoFactorSetupHeader } from '@/modules/settings/components/TwoFactorSetupHeader';
import { useTwoFactorSetupStore } from '@/modules/settings/stores/useTwoFactorSetupStore';
import type { TwoFactorBackupStepProps } from '@/modules/settings/types/types';
import { resources } from '@/resources';
import { Button } from '@/shared/components/ui/button';

const { twoFactor } = resources.settings.security;

/** Step 3: the backup codes, shown once. */
export const TwoFactorBackupStep = ({ backupCodes }: TwoFactorBackupStepProps) => {
  const reset = useTwoFactorSetupStore((state) => state.reset);

  return (
    <div className="flex flex-col gap-3.5 py-3.5">
      <TwoFactorSetupHeader step={3} />
      <p className="max-w-[60ch] pt-3.5 text-sm text-muted-foreground">
        {twoFactor.backupStep}{' '}
        <strong className="font-medium text-foreground">{twoFactor.backupWarning}</strong>
      </p>
      <BackupCodes codes={backupCodes}>
        <Button size="sm" className="ml-auto" onClick={reset}>
          {twoFactor.done}
        </Button>
      </BackupCodes>
    </div>
  );
};
