import type { UserConfirmDialogProps } from '@/modules/admin/users/types/types';
import { resources } from '@/resources';
import { Button } from '@/shared/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog';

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
  <Dialog open={open} onOpenChange={onClose}>
    <DialogContent showCloseButton={false}>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </DialogHeader>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          {text.cancel}
        </Button>
        <Button loading={pending} onClick={onConfirm}>
          {pending ? text.working : confirmLabel}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
);
