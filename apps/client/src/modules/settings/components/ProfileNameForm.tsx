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

const { name: text } = resources.settings.profile;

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
        toast.success(text.saved);
      },
      onError: (error) => setServerError(setError, ['name'], 'name', error.message),
    });

  return (
    <form onSubmit={(event) => void handleSubmit(onSubmit)(event)} noValidate>
      <SettingsRow label={text.label} stacked>
        <div className="flex flex-col gap-1">
          <div className="flex items-end justify-between gap-2">
            <Input
              aria-label={text.label}
              autoComplete="name"
              className="max-w-80"
              {...fieldProps}
              {...register('name')}
            />
            <Button type="submit" disabled={!isDirty} loading={isPending}>
              {isPending ? text.saving : text.save}
            </Button>
          </div>
          <FieldError id={errorId}>{errors.name?.message}</FieldError>
        </div>
      </SettingsRow>
    </form>
  );
};
