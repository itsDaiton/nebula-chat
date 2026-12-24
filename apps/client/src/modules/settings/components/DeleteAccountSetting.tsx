import { DeleteAccountForm } from '@/modules/settings/components/DeleteAccountForm';
import { SettingsRow } from '@/modules/settings/components/SettingsRow';
import { resources } from '@/resources';
import { Button } from '@/shared/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/shared/components/ui/dialog';

const { deleteAccount } = resources.settings.account;

const ACTIONS_BESIDE_SUBMIT = [
  'grid grid-flow-dense grid-cols-[1fr_auto] items-center gap-x-2 gap-y-4 [&>output]:col-span-2',
  '[&>form]:contents [&>form>div]:contents [&>form>div>*]:col-span-2',
  '[&_[type=submit]]:col-span-1 [&_[type=submit]]:col-start-2 [&_[type=submit]]:mt-0',
  '[&_[type=submit]]:border [&_[type=submit]]:border-destructive [&_[type=submit]]:bg-[#d92626] [&_[type=submit]]:text-white [&_[type=submit]]:hover:bg-[#d92626]/85',
].join(' ');

/** The Delete account row; its button opens a confirmation over the Settings dialog. */
export const DeleteAccountSetting = () => (
  <SettingsRow label={deleteAccount.label} description={deleteAccount.description}>
    <Dialog>
      <DialogTrigger render={<Button variant="destructive" size="sm" />}>
        {deleteAccount.action}
      </DialogTrigger>
      <DialogContent
        role="alertdialog"
        className="app-shell [&>[data-slot=dialog-close]]:text-muted-foreground shadow-[var(--elevation-popup),0_0_0_100vmax_var(--scrim)] sm:max-w-[440px]"
      >
        <DialogHeader>
          <DialogTitle>{deleteAccount.dialogTitle}</DialogTitle>
          <DialogDescription>{deleteAccount.warning}</DialogDescription>
        </DialogHeader>
        {/* The form dissolves into this grid, so its own submit button sits beside Cancel. */}
        <div className={ACTIONS_BESIDE_SUBMIT}>
          <DeleteAccountForm />
          <DialogClose
            render={<Button variant="outline" className="col-start-1 justify-self-end" />}
          >
            {deleteAccount.cancel}
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  </SettingsRow>
);
