import { AuthFieldError } from '@/modules/auth/components/AuthFieldError';
import { usePasswordVisibilityStore } from '@/modules/auth/stores/usePasswordVisibilityStore';
import type { AuthFormFieldProps } from '@/modules/auth/types/types';
import { Field, FieldLabel } from '@/shared/components/ui/field';
import { Input } from '@/shared/components/ui/input';
import { PasswordInput } from '@/shared/components/ui/password-input';
import { useFieldIds } from '@/shared/hooks/useFieldIds';
import { useOnUnmount } from '@/shared/hooks/useOnUnmount';

/** A labelled input whose error is wired to it with aria-errormessage. */
export const AuthFormField = ({
  label,
  type,
  autoComplete,
  registration,
  error,
  labelAction,
}: AuthFormFieldProps) => {
  const { visibleFields, togglePasswordVisibility, hidePassword } = usePasswordVisibilityStore();
  const { id, errorId, fieldProps: invalid } = useFieldIds(Boolean(error));
  // Leaving a password field, by whatever route, masks the next one.
  const hideOnLeave = useOnUnmount(hidePassword);

  return (
    <Field
      data-invalid={Boolean(error)}
      className="relative gap-1.5 data-[invalid=true]:text-foreground"
      ref={type === 'password' ? hideOnLeave : undefined}
    >
      <FieldLabel htmlFor={id} className="leading-normal">
        {label}
      </FieldLabel>
      {type === 'password' ? (
        <PasswordInput
          autoComplete={autoComplete}
          visible={Boolean(visibleFields[registration.name])}
          onToggleVisibility={() => togglePasswordVisibility(registration.name)}
          {...invalid}
          {...registration}
        />
      ) : (
        <Input type={type} autoComplete={autoComplete} {...invalid} {...registration} />
      )}
      <AuthFieldError id={errorId} message={error} />
      {/* Shown in the label row but after the input in the DOM, so Tab goes straight from field to field. */}
      {labelAction && (
        <div className="absolute top-0 right-0 flex h-5 w-auto! items-center">{labelAction}</div>
      )}
    </Field>
  );
};
