import type { UserConfirmDialogProps } from '@/modules/admin/users/types/types';
import { resources } from '@/resources';
import { Button } from '@/shared/components/ui/button';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/shared/components/ui/alert-dialog';

const text = resources.admin.users.actions;

export const UserConfirmDialog = ({
  open,
  onClose,
  title,
  description,
  confirmLabel,
  pending,
  onConfirm,
}: UserConfirmDialogProps) => (
  <AlertDialog open={open} onOpenChange={onClose}>
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>{title}</AlertDialogTitle>
        <AlertDialogDescription>{description}</AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <Button variant="outline" onClick={onClose}>
          {text.cancel}
        </Button>
        <Button loading={pending} onClick={onConfirm}>
          {pending ? text.working : confirmLabel}
        </Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
);
