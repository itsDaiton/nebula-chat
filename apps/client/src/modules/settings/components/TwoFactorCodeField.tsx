import { TotpInput } from '@/shared/components/form/TotpInput';
import type { TwoFactorCodeFieldProps } from '@/modules/settings/types/types';
import { resources } from '@/resources';
import { Button } from '@/shared/components/ui/button';
import { FieldError } from '@/shared/components/ui/field';
import { TOTP_CODE_LENGTH } from '@/shared/config/totp';
import { useFieldIds } from '@/shared/hooks/useFieldIds';

const { twoFactor } = resources.settings.security;

/** The 6-digit code input with its submit button and inline failure, shared by the setup and step-up forms. */
export const TwoFactorCodeField = ({
  code,
  onChange,
  isPending,
  error,
}: TwoFactorCodeFieldProps) => {
  const { id, fieldProps } = useFieldIds(Boolean(error));

  return (
    <>
      <label htmlFor={id} className="text-[13px] font-medium">
        {twoFactor.code}
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <TotpInput
          value={code}
          onChange={onChange}
          id={id}
          aria-invalid={fieldProps['aria-invalid']}
        />
        <Button type="submit" disabled={code.length !== TOTP_CODE_LENGTH || isPending}>
          {twoFactor.verify}
        </Button>
      </div>
      <FieldError>{error}</FieldError>
    </>
  );
};
