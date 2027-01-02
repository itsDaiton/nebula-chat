import { PasswordPrompt } from '@/modules/settings/components/password/PasswordPrompt';
import { SetupHeader } from '@/modules/settings/components/twoFactor/SetupHeader';
import { useEnableTwoFactor } from '@/modules/settings/hooks/useTwoFactor';
import { useTwoFactorSetupStore } from '@/modules/settings/stores/twoFactor';
import { resources } from '@/resources';

const { twoFactor } = resources.settings.security;

/** Step 1: the password that starts the setup. */
export const PasswordStep = () => {
  const { goToStep, reset } = useTwoFactorSetupStore();
  const enable = useEnableTwoFactor();

  return (
    <div className="flex flex-col gap-3 py-3.5">
      <SetupHeader step={1} />
      <PasswordPrompt
        prompt={twoFactor.passwordStep}
        submitLabel={twoFactor.continue}
        isPending={enable.isPending}
        error={enable.error?.message}
        onCancel={reset}
        onSubmit={(password) =>
          enable.mutate(password, {
            onSuccess: ({ totpURI, backupCodes }) =>
              goToStep({ name: 'scan', totpURI, backupCodes }),
          })
        }
      />
    </div>
  );
};
