import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { TwoFactorSetupHeader } from '@/modules/settings/components/TwoFactorSetupHeader';
import { TwoFactorCodeField } from '@/modules/settings/components/TwoFactorCodeField';
import { useVerifyTotp } from '@/modules/settings/hooks/useTwoFactor';
import { useTwoFactorSetupStore } from '@/modules/settings/stores/useTwoFactorSetupStore';
import type { SetupCodeValues } from '@/modules/settings/types/types';
import { setupCodeSchema } from '@/modules/settings/utils/settingsSchemas';
import { resources } from '@/resources';

const { twoFactor } = resources.settings.security;

/** Verifies a code on the signed-in session, the step-up an Admin who signed in without a challenge needs. */
export const TwoFactorVerifyStep = () => {
  const { reset } = useTwoFactorSetupStore();
  const { control, handleSubmit } = useForm<SetupCodeValues>({
    resolver: zodResolver(setupCodeSchema),
    defaultValues: { code: '' },
  });
  const verify = useVerifyTotp({ pastCache: true });

  return (
    <form
      className="flex flex-col gap-3 px-4 py-3.5"
      onSubmit={(event) =>
        void handleSubmit(({ code }) =>
          verify.mutate(code, {
            onSuccess: () => {
              reset();
              toast.success(twoFactor.verified);
            },
          }),
        )(event)
      }
    >
      <TwoFactorSetupHeader text={twoFactor.verifyStep} onCancel={reset} />
      <TwoFactorCodeField
        control={control}
        isPending={verify.isPending}
        error={verify.error?.message}
      />
    </form>
  );
};
