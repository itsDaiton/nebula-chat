import { ExternalLinkIcon } from 'lucide-react';
import type { FullContentDialogProps } from '@/modules/inspector/types/types';
import { Button } from '@/shared/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/shared/components/ui/dialog';

/** A button that opens a dialog holding the whole of something the Inspector only clips. */
export const FullContentDialog = ({
  trigger,
  triggerClassName,
  title,
  description,
  children,
}: FullContentDialogProps) => (
  <Dialog>
    <DialogTrigger render={<Button variant="secondary" size="sm" className={triggerClassName} />}>
      <ExternalLinkIcon />
      {trigger}
    </DialogTrigger>
    <DialogContent className="max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)] sm:max-w-2xl">
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </DialogHeader>
      <div className="flex min-h-0 flex-col gap-4 overflow-y-auto">{children}</div>
    </DialogContent>
  </Dialog>
);
