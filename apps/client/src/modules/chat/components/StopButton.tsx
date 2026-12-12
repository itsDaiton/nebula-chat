import { SquareIcon } from 'lucide-react';
import type { StopButtonProps } from '@/modules/chat/types/types';
import { FILLED_BUTTON } from '@/modules/chat/utils/filledButton';
import { resources } from '@/resources';
import { IconButton } from '@/shared/components/ui/icon-button';

// Not a submit button: it stops the reply streaming, it never sends the composer's text.
export const StopButton = ({ onStop }: StopButtonProps) => (
  <IconButton
    type="button"
    size="icon"
    label={resources.chat.stopReply}
    className={FILLED_BUTTON}
    onClick={onStop}
  >
    <SquareIcon className="size-3 fill-current" />
  </IconButton>
);
