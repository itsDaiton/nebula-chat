import { useController } from 'react-hook-form';
import type { TwoFactorCodeFieldProps } from '@/modules/settings/types/types';
import { resources } from '@/resources';
import { TotpInput } from '@/shared/components/form/TotpInput';
import { Button } from '@/shared/components/ui/button';
import { FieldError } from '@/shared/components/ui/field';
import { TOTP_CODE_LENGTH } from '@/shared/config/totp';
import { useFieldIds } from '@/shared/hooks/useFieldIds';

const { twoFactor } = resources.settings.security;

/** The 6-digit code input with its submit button and inline failure, shared by the setup and step-up forms. */
export const TwoFactorCodeField = ({ control, isPending, error }: TwoFactorCodeFieldProps) => {
  const { field } = useController({ control, name: 'code' });
  const { id, fieldProps } = useFieldIds(Boolean(error));

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {twoFactor.code}
      </label>
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="[&_[data-slot=input-otp-group]]:gap-1.5 max-sm:[&_[data-slot=input-otp-slot]]:h-11 sm:[&_[data-slot=input-otp-slot]]:w-[34px]">
          <TotpInput
            value={field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
            id={id}
            aria-invalid={fieldProps['aria-invalid']}
          />
        </div>
        <Button
          type="submit"
          size="sm"
          className="h-10"
          disabled={field.value.length !== TOTP_CODE_LENGTH || isPending}
        >
          {twoFactor.verify}
        </Button>
      </div>
      <FieldError>{error}</FieldError>
    </div>
  );
};
