import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { SetupHeader } from '@/modules/settings/components/twoFactor/SetupHeader';
import { CodeField } from '@/modules/settings/components/twoFactor/CodeField';
import { useVerifyTotp } from '@/modules/settings/hooks/useTwoFactor';
import { useTwoFactorSetupStore } from '@/modules/settings/stores/twoFactor';
import type { SetupCodeValues } from '@/modules/settings/types/types';
import { setupCodeSchema } from '@/modules/settings/utils/settingsSchemas';
import { resources } from '@/resources';

const { twoFactor } = resources.settings.security;

/** Verifies a code on the signed-in session, the step-up an Admin who signed in without a challenge needs. */
export const VerifyStep = () => {
  const { reset } = useTwoFactorSetupStore();
  const { control, handleSubmit } = useForm<SetupCodeValues>({
    resolver: zodResolver(setupCodeSchema),
    defaultValues: { code: '' },
  });
  const verify = useVerifyTotp({ pastCache: true });

  return (
    <form
      className="flex flex-col gap-3 py-3.5"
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
      <SetupHeader text={twoFactor.verifyStep} onCancel={reset} />
      <CodeField control={control} isPending={verify.isPending} error={verify.error?.message} />
    </form>
  );
};
