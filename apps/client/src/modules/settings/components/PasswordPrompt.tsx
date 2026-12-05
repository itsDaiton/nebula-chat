import { useForm } from 'react-hook-form';
import type { PasswordPromptProps } from '@/modules/settings/types/types';
import { resources } from '@/resources';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { useFieldIds } from '@/shared/hooks/useFieldIds';
import { FieldError } from '@/shared/components/ui/field';

const { twoFactor } = resources.settings.security;

/** Asks for the password the two-factor actions require, with the failure shown beneath. */
export const PasswordPrompt = ({
  prompt,
  submitLabel,
  isPending,
  error,
  onSubmit,
  onCancel,
}: PasswordPromptProps) => {
  const { id, fieldProps } = useFieldIds(Boolean(error));
  const { register, handleSubmit, watch } = useForm<{ password: string }>({
    defaultValues: { password: '' },
  });

  return (
    <form
      onSubmit={(event) => void handleSubmit(({ password }) => onSubmit(password))(event)}
      className="flex max-w-sm flex-col gap-2"
    >
      <label htmlFor={id} className="text-[13px] text-muted-foreground">
        {prompt}
      </label>
      <Input
        type="password"
        autoComplete="current-password"
        {...fieldProps}
        {...register('password', { required: true })}
      />
      {error && <FieldError>{error}</FieldError>}
      <div className="flex gap-2">
        <Button type="submit" disabled={!watch('password')} loading={isPending}>
          {isPending ? twoFactor.working : submitLabel}
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          {twoFactor.cancel}
        </Button>
      </div>
    </form>
  );
};
