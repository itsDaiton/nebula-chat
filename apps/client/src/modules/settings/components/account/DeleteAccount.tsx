import { DeleteForm } from '@/modules/settings/components/account/DeleteForm';
import { SettingsRow } from '@/modules/settings/components/dialog/SettingsRow';
import { resources } from '@/resources';
import { Button } from '@/shared/components/ui/button';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/shared/components/ui/alert-dialog';

const { deleteAccount } = resources.settings.account;

/** The Delete account row; its button opens a confirmation over the Settings dialog. */
export const DeleteAccount = () => (
  <SettingsRow label={deleteAccount.label} description={deleteAccount.description}>
    <AlertDialog>
      <AlertDialogTrigger render={<Button variant="destructive" size="sm" />}>
        {deleteAccount.action}
      </AlertDialogTrigger>
      <AlertDialogContent className="app-shell sm:max-w-[440px]">
        <AlertDialogHeader>
          <AlertDialogTitle>{deleteAccount.dialogTitle}</AlertDialogTitle>
          <AlertDialogDescription>{deleteAccount.warning}</AlertDialogDescription>
        </AlertDialogHeader>
        <DeleteForm
          cancel={
            <AlertDialogCancel render={<Button variant="outline" />}>
              {deleteAccount.cancel}
            </AlertDialogCancel>
          }
        />
      </AlertDialogContent>
    </AlertDialog>
  </SettingsRow>
);
