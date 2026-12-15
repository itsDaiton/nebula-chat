import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { OwnKeyStatus } from '@/libs/api/generated/model/ownKeyStatus';
import { useRemoveOwnKey, useSaveOwnKey } from '@/libs/api/generated/own-keys/own-keys';
import { SettingsRow } from '@/modules/settings/components/SettingsRow';
import { useOwnKeyMutationOptions } from '@/modules/settings/hooks/useOwnKeys';
import type { OwnKeySettingProps, OwnKeyValues } from '@/modules/settings/types/types';
import { useOwnKeyEditStore } from '@/modules/settings/stores/useOwnKeyEditStore';
import { ownKeySchema } from '@/modules/settings/utils/settingsSchemas';
import { ownKeyErrorMessage } from '@/modules/settings/utils/ownKeys';
import { resources } from '@/resources';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { cn } from '@/shared/utils/cn';
import { FieldError } from '@/shared/components/ui/field';
import { useFieldIds } from '@/shared/hooks/useFieldIds';

const text = resources.settings.ownKeys;

/** One provider's key: write-only input to save or replace it, and its last four characters, status and removal once stored. */
export const OwnKeySetting = ({ provider, stored }: OwnKeySettingProps) => {
  const name = text.providers[provider];
  const isEditing = useOwnKeyEditStore((state) => state.editing === provider);
  const { startEditing, stopEditing } = useOwnKeyEditStore.getState();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<OwnKeyValues>({
    resolver: zodResolver(ownKeySchema),
    mode: 'onTouched',
    defaultValues: { key: '' },
  });
  const { errorId, fieldProps } = useFieldIds(Boolean(errors.key));
  const options = useOwnKeyMutationOptions();
  const save = useSaveOwnKey(options);
  const removal = useRemoveOwnKey(options);
  const showInput = !stored || isEditing;
  const error = save.error ?? removal.error;

  const onSubmit = handleSubmit((values) => {
    removal.reset();
    save.mutate(
      { provider, data: { key: values.key } },
      {
        onSuccess: () => {
          // The key leaves the page the moment it is sent.
          reset();
          stopEditing();
          toast.success(text.saved);
        },
      },
    );
  });

  const onRemove = () => {
    save.reset();
    removal.mutate({ provider }, { onSuccess: () => toast.success(text.removed) });
  };

  const description = stored ? (
    <span className="flex flex-wrap items-center gap-2">
      <span className="font-mono">{text.stored(stored.lastFour)}</span>
      <Badge variant="outline">{text.status[stored.status]}</Badge>
      {stored.status === OwnKeyStatus.invalid && <span>{text.invalidHint}</span>}
    </span>
  ) : (
    text.none
  );

  return (
    <SettingsRow label={text.label(name)} description={description} stacked={showInput}>
      <div className={cn('flex flex-col gap-2', !showInput && 'sm:items-end')}>
        {showInput ? (
          <form onSubmit={(event) => void onSubmit(event)} className="flex gap-2" noValidate>
            <Input
              className="flex-1"
              type="password"
              autoComplete="off"
              spellCheck={false}
              aria-label={text.inputLabel(name)}
              {...fieldProps}
              {...register('key')}
            />
            <Button type="submit" loading={save.isPending}>
              {save.isPending ? text.saving : text.save}
            </Button>
            {isEditing && (
              <Button type="button" variant="ghost" onClick={stopEditing}>
                {text.cancel}
              </Button>
            )}
          </form>
        ) : (
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => startEditing(provider)}>
              {text.replace}
            </Button>
            <Button variant="ghost" loading={removal.isPending} onClick={onRemove}>
              {text.remove}
            </Button>
          </div>
        )}
        <FieldError id={errorId}>{errors.key?.message}</FieldError>
        {error && <FieldError>{ownKeyErrorMessage(error)}</FieldError>}
      </div>
    </SettingsRow>
  );
};
