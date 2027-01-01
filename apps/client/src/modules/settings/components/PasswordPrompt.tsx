import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { usePasswordVisibilityStore } from '@/modules/auth/stores/usePasswordVisibilityStore';
import type { PasswordPromptProps, PasswordPromptValues } from '@/modules/settings/types/types';
import { passwordPromptSchema } from '@/modules/settings/utils/settingsSchemas';
import { resources } from '@/resources';
import { Button } from '@/shared/components/ui/button';
import { FieldError, FieldLabel } from '@/shared/components/ui/field';
import { PasswordInput } from '@/shared/components/ui/password-input';
import { useFieldIds } from '@/shared/hooks/useFieldIds';
import { useOnUnmount } from '@/shared/hooks/useOnUnmount';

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
  const { visibleFields, togglePasswordVisibility, hidePassword } = usePasswordVisibilityStore();
  const hideOnLeave = useOnUnmount(hidePassword);
  const { register, handleSubmit, watch } = useForm<PasswordPromptValues>({
    resolver: zodResolver(passwordPromptSchema),
    defaultValues: { password: '' },
  });
  const field = register('password');

  return (
    <form
      ref={hideOnLeave}
      onSubmit={(event) => void handleSubmit(({ password }) => onSubmit(password))(event)}
      className="flex max-w-sm flex-col gap-2"
    >
      <FieldLabel htmlFor={id} className="leading-normal">
        {prompt}
      </FieldLabel>
      <PasswordInput
        autoComplete="current-password"
        visible={Boolean(visibleFields[field.name])}
        onToggleVisibility={() => togglePasswordVisibility(field.name)}
        {...fieldProps}
        {...field}
      />
      <FieldError>{error}</FieldError>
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
