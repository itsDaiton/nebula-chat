import { useController } from 'react-hook-form';
import type { TwoFactorCodeFieldProps } from '@/modules/settings/types/types';
import { resources } from '@/resources';
import { TotpInput } from '@/shared/components/form/TotpInput';
import { Button } from '@/shared/components/ui/button';
import { FieldError, FieldLabel } from '@/shared/components/ui/field';
import { TOTP_CODE_LENGTH } from '@/shared/config/totp';
import { useFieldIds } from '@/shared/hooks/useFieldIds';

const { twoFactor } = resources.settings.security;

/** The 6-digit code input with its submit button and inline failure, shared by the setup and step-up forms. */
export const TwoFactorCodeField = ({ control, isPending, error }: TwoFactorCodeFieldProps) => {
  const { field } = useController({ control, name: 'code' });
  const { id, fieldProps } = useFieldIds(Boolean(error));

  return (
    <div className="flex flex-col gap-1.5">
      <FieldLabel htmlFor={id} className="leading-normal">
        {twoFactor.code}
      </FieldLabel>
      <div className="flex flex-wrap items-center gap-2.5">
        <TotpInput
          value={field.value}
          onChange={field.onChange}
          onBlur={field.onBlur}
          id={id}
          aria-invalid={fieldProps['aria-invalid']}
        />
        <Button
          type="submit"
          size="sm"
          className="h-10"
          disabled={field.value.length !== TOTP_CODE_LENGTH}
          loading={isPending}
        >
          {isPending ? twoFactor.working : twoFactor.verify}
        </Button>
      </div>
      <FieldError>{error}</FieldError>
    </div>
  );
};
