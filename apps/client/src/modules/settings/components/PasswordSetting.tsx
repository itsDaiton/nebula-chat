import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { authQueryKeys } from '@/libs/auth/utils/authQueryKeys';
import { AuthForm } from '@/modules/auth/components/AuthForm';
import { CHANGE_PASSWORD_FORM } from '@/modules/settings/utils/settingsForms';
import { useHasPassword, usePasswordChangedAt } from '@/modules/settings/hooks/useHasPassword';
import { SettingsRow } from '@/modules/settings/components/SettingsRow';
import { usePasswordChangeStore } from '@/modules/settings/stores/usePasswordChangeStore';
import { resources } from '@/resources';
import { Button } from '@/shared/components/ui/button';
import { useOnUnmount } from '@/shared/hooks/useOnUnmount';
import { formatLongRelativeTime } from '@/shared/utils/format/relativeTime';
import { useNow } from '@/shared/hooks/useNow';

const { changePassword } = resources.settings;

/** The Password row; its button unfolds the Password change form beneath it. */
export const PasswordSetting = () => {
  const { isPasswordFormOpen, togglePasswordForm, closePasswordForm } = usePasswordChangeStore();
  const now = useNow();
  const queryClient = useQueryClient();
  const { data: hasPassword, isPending } = useHasPassword();
  const { data: changedAt } = usePasswordChangedAt();
  // The form folds away again whenever Settings leaves the Security section.
  const foldOnLeave = useOnUnmount(closePasswordForm);

  const onChanged = () => {
    closePasswordForm();
    void queryClient.invalidateQueries({ queryKey: authQueryKeys.accounts });
    toast.success(changePassword.done);
  };

  // Unknown (still loading, or the lookup failed) keeps the row; only a known social-only user loses it.
  if (hasPassword === false) return null;

  const known = changedAt
    ? changePassword.changedAgo(formatLongRelativeTime(changedAt, now))
    : changePassword.description;
  // While loading, the line keeps its height empty: a sentence there would be swapped for another.
  const description = isPending ? '\u00A0' : known;

  return (
    <div ref={foldOnLeave}>
      <SettingsRow label={changePassword.title} description={description}>
        <Button
          variant="outline"
          size="sm"
          onClick={togglePasswordForm}
          aria-expanded={isPasswordFormOpen}
        >
          {isPasswordFormOpen ? changePassword.cancel : changePassword.open}
        </Button>
      </SettingsRow>
      {isPasswordFormOpen && (
        <div className="max-w-sm pt-1 pb-4">
          <AuthForm config={CHANGE_PASSWORD_FORM} header="none" compact onSuccess={onChanged} />
        </div>
      )}
    </div>
  );
};
