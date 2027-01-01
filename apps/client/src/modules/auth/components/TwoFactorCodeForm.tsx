import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { AuthFieldError } from '@/modules/auth/components/AuthFieldError';
import { FormAlert } from '@/shared/components/form/FormAlert';
import { TotpInput } from '@/shared/components/form/TotpInput';
import { useVerifySecondFactor } from '@/modules/auth/hooks/useVerifySecondFactor';
import type { TwoFactorCodeFormProps, TwoFactorCodeValues } from '@/modules/auth/types/types';
import { AuthRequestError } from '@/modules/auth/utils/authRequestError';
import { authOutcomeOf } from '@/modules/auth/utils/authOutcome';
import { backupCodeSchema, totpCodeSchema } from '@/modules/auth/utils/authSchemas';
import { resources } from '@/resources';
import { Button } from '@/shared/components/ui/button';
import { Checkbox } from '@/shared/components/ui/checkbox';
import { Input } from '@/shared/components/ui/input';
import { Label } from '@/shared/components/ui/label';
import { useFieldIds } from '@/shared/hooks/useFieldIds';
import { setServerError } from '@/shared/utils/setServerError';

const { twoFactor } = resources.auth;

/** The code (or a backup code) that finishes a sign-in held back for its second factor. */
export const TwoFactorCodeForm = ({
  method,
  canTrustDevice,
  onOutcome,
}: TwoFactorCodeFormProps) => {
  const { mutate, isPending } = useVerifySecondFactor();
  const {
    control,
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<TwoFactorCodeValues>({
    resolver: zodResolver(method === 'totp' ? totpCodeSchema : backupCodeSchema),
    mode: 'onTouched',
    defaultValues: { code: '', trustDevice: canTrustDevice },
  });
  const codeError = errors.code?.message;
  const { id: codeId, errorId, fieldProps: invalid } = useFieldIds(Boolean(codeError));

  const onSubmit = (values: TwoFactorCodeValues) =>
    mutate(
      { method, ...values },
      {
        onError: (error) => {
          const outcome = authOutcomeOf(error);
          if (outcome) return onOutcome(outcome);
          const target = error instanceof AuthRequestError ? error.field : undefined;
          setServerError(setError, ['code'], target, error.message);
        },
      },
    );

  return (
    <form
      aria-label={twoFactor.title}
      noValidate
      onSubmit={(event) => void handleSubmit(onSubmit)(event)}
      className="mt-[18px] flex flex-col gap-4"
    >
      <FormAlert message={errors.root?.server?.message} />
      <div className="flex flex-col gap-2">
        <Label htmlFor={codeId} className="sr-only">
          {method === 'totp' ? twoFactor.code : twoFactor.backupCode}
        </Label>
        {method === 'totp' ? (
          <Controller
            control={control}
            name="code"
            render={({ field }) => (
              <TotpInput
                size="large"
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                autoFocus
                {...invalid}
              />
            )}
          />
        ) : (
          <Input
            autoComplete="one-time-code"
            autoFocus
            spellCheck={false}
            className="font-mono"
            {...invalid}
            {...register('code')}
          />
        )}
        <AuthFieldError id={errorId} message={codeError} />
      </div>
      {canTrustDevice && (
        <Label className="leading-normal font-normal text-foreground-secondary max-sm:min-h-11">
          <Controller
            control={control}
            name="trustDevice"
            render={({ field }) => (
              <Checkbox checked={field.value} onCheckedChange={field.onChange} />
            )}
          />
          {twoFactor.trustDevice}
        </Label>
      )}
      <Button type="submit" size="lg" className="w-full" loading={isPending}>
        {isPending ? twoFactor.verifying : twoFactor.verify}
      </Button>
    </form>
  );
};
