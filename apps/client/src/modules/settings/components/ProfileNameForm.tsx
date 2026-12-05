import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { SettingsRow } from '@/modules/settings/components/SettingsRow';
import { useUpdateName } from '@/modules/settings/hooks/useUpdateName';
import type { ProfileNameFormProps, ProfileNameValues } from '@/modules/settings/types/types';
import { profileNameSchema } from '@/modules/settings/utils/settingsSchemas';
import { resources } from '@/resources';
import { Button } from '@/shared/components/ui/button';
import { FieldError } from '@/shared/components/ui/field';
import { Input } from '@/shared/components/ui/input';
import { useFieldIds } from '@/shared/hooks/useFieldIds';
import { setServerError } from '@/shared/utils/setServerError';

const { name: copy } = resources.settings.profile;

/** The Full name row: edit in place, Save once it differs from the saved name. */
export const ProfileNameForm = ({ name }: ProfileNameFormProps) => {
  const { mutate, isPending } = useUpdateName();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm<ProfileNameValues>({
    resolver: zodResolver(profileNameSchema),
    mode: 'onTouched',
    defaultValues: { name },
  });

  const { errorId, fieldProps } = useFieldIds(Boolean(errors.name));

  const onSubmit = (values: ProfileNameValues) =>
    mutate(values, {
      onSuccess: () => {
        reset(values);
        toast.success(copy.saved);
      },
      onError: (error) => setServerError(setError, ['name'], 'name', error.message),
    });

  return (
    <form onSubmit={(event) => void handleSubmit(onSubmit)(event)} noValidate>
      <SettingsRow label={copy.label}>
        <div className="flex w-full flex-col gap-1 sm:w-80">
          <div className="flex gap-2">
            <Input
              aria-label={copy.label}
              autoComplete="name"
              {...fieldProps}
              {...register('name')}
            />
            <Button type="submit" variant="outline" disabled={!isDirty} loading={isPending}>
              {isPending ? copy.saving : copy.save}
            </Button>
          </div>
          <FieldError id={errorId}>{errors.name?.message}</FieldError>
        </div>
      </SettingsRow>
    </form>
  );
};
