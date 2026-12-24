import { toast } from 'sonner';
import { AuthForm } from '@/modules/auth/components/AuthForm';
import { useAfterSignOut } from '@/modules/auth/hooks/useAfterSignOut';
import {
  CONFIRM_DELETE_ACCOUNT_FORM,
  DELETE_ACCOUNT_FORM,
} from '@/modules/settings/utils/settingsForms';
import type { DeleteAccountFormProps } from '@/modules/settings/types/types';
import { useHasPassword } from '@/modules/settings/hooks/useHasPassword';
import { resources } from '@/resources';
import { Skeleton } from '@/shared/components/ui/skeleton';

/** Confirms the deletion: with the password if the user has one, else with their recent sign-in. */
export const DeleteAccountForm = ({ cancel }: DeleteAccountFormProps) => {
  const { data: hasPassword, isPending } = useHasPassword();
  const afterSignOut = useAfterSignOut();

  const onDeleted = () => {
    toast.success(resources.settings.account.deleteAccount.done);
    afterSignOut();
  };

  if (isPending) {
    return (
      <output
        aria-label={resources.settings.account.deleteAccount.loading}
        className="flex flex-col gap-3"
      >
        <Skeleton className="h-9" />
        <Skeleton className="h-9" />
        <span className="self-end">{cancel}</span>
      </output>
    );
  }

  // If the lookup fails, ask for a password: most accounts have one, and the server checks anyway.
  return hasPassword === false ? (
    <AuthForm
      config={CONFIRM_DELETE_ACCOUNT_FORM}
      header="description"
      compact
      cancel={cancel}
      onSuccess={onDeleted}
    />
  ) : (
    <AuthForm
      config={DELETE_ACCOUNT_FORM}
      header="none"
      compact
      cancel={cancel}
      onSuccess={onDeleted}
    />
  );
};
