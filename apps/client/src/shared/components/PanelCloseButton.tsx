import { XIcon } from 'lucide-react';
import { IconButton } from '@/shared/components/ui/icon-button';
import type { PanelCloseButtonProps } from '@/shared/types/types';

/** The one way to close a right panel, at the end of its first row. */
export const PanelCloseButton = ({ label, onClick }: PanelCloseButtonProps) => (
  <IconButton
    variant="ghost"
    size="icon"
    className="ml-auto size-7 text-muted-foreground max-sm:size-11"
    label={label}
    onClick={onClick}
  >
    <XIcon />
  </IconButton>
);
