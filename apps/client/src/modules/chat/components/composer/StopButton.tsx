import { SquareIcon } from 'lucide-react';
import { stopReply } from '@/modules/chat/streaming/reply/controls';
import { FILLED_BUTTON } from '@/modules/chat/utils/composer/filledButton';
import { resources } from '@/resources';
import { IconButton } from '@/shared/components/ui/icon-button';

// Not a submit button: it stops the reply streaming, it never sends the composer's text.
export const StopButton = () => (
  <IconButton
    type="button"
    size="icon"
    label={resources.chat.stopReply}
    className={FILLED_BUTTON}
    onClick={() => void stopReply()}
  >
    <SquareIcon className="size-3 fill-current" />
  </IconButton>
);
