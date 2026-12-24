import { PROFILE_IMAGE_CONTENT_TYPES } from '@nebula-chat/contracts';
import { Loader2Icon } from 'lucide-react';
import { useRef } from 'react';
import type { ChangeEvent } from 'react';
import { toast } from 'sonner';
import { useGetProfileImageSettings } from '@/libs/api/generated/profile-image/profile-image';
import { SettingsRow } from '@/modules/settings/components/SettingsRow';
import { useProfileImageRemoval } from '@/modules/settings/hooks/useProfileImageRemoval';
import { useProfileImageUpload } from '@/modules/settings/hooks/useProfileImageUpload';
import type { ProfileImageSettingProps } from '@/modules/settings/types/types';
import { profileImageErrorMessage } from '@/modules/settings/utils/profileImage';
import { resources } from '@/resources';
import { Avatar, AvatarFallback, AvatarImage } from '@/shared/components/ui/avatar';
import { Button } from '@/shared/components/ui/button';
import { FieldError } from '@/shared/components/ui/field';
import { initialsOf } from '@/shared/utils/initialsOf';

const { image: text } = resources.settings.profile;

/** The Profile image row: the Avatar large, uploaded straight from the picker, removable while set. */
export const ProfileImageSetting = ({ name, image }: ProfileImageSettingProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  // Unknown until it answers, and a failure reads as off: Upload only shows when it can work.
  const { data: settings } = useGetProfileImageSettings({ query: { meta: { inlineError: true } } });
  const upload = useProfileImageUpload();
  const removal = useProfileImageRemoval();
  const isPending = upload.isPending || removal.isPending;
  // Only the latest attempt's failure is shown.
  const error = upload.submittedAt > removal.submittedAt ? upload.error : removal.error;

  const onPick = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Cleared, so picking the same file again still fires a change.
    event.target.value = '';
    if (!file) return;
    removal.reset();
    upload.mutate(file, { onSuccess: () => toast.success(text.uploaded) });
  };

  const onRemove = () => {
    upload.reset();
    removal.mutate(undefined, { onSuccess: () => toast.success(text.removed) });
  };

  return (
    <SettingsRow label={text.label} description={text.description}>
      <div className="flex flex-col gap-2 sm:items-end">
        <div className="flex flex-wrap items-center gap-4">
          <div className="relative" aria-busy={isPending}>
            <Avatar className="size-12">
              {image && <AvatarImage src={image} alt={name} />}
              <AvatarFallback className="text-base">{initialsOf(name)}</AvatarFallback>
            </Avatar>
            {upload.isPending && (
              <Loader2Icon
                aria-label={text.uploading}
                className="absolute inset-0 m-auto size-4 animate-spin"
              />
            )}
          </div>
          {settings?.uploadsEnabled && (
            <>
              <input
                ref={inputRef}
                type="file"
                accept={PROFILE_IMAGE_CONTENT_TYPES.join(',')}
                hidden
                aria-label={text.label}
                onChange={onPick}
              />
              <Button
                variant="outline"
                size="sm"
                disabled={removal.isPending}
                loading={upload.isPending}
                onClick={() => inputRef.current?.click()}
              >
                {text.upload}
              </Button>
            </>
          )}
          {/* A provider's Profile image stays removable with uploads switched off. */}
          {image && (
            <Button
              variant="ghost"
              size="sm"
              disabled={upload.isPending}
              loading={removal.isPending}
              onClick={onRemove}
            >
              {text.remove}
            </Button>
          )}
        </div>
        {error && <FieldError>{profileImageErrorMessage(error)}</FieldError>}
      </div>
    </SettingsRow>
  );
};
