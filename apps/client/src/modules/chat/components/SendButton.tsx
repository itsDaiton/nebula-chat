import { ArrowUpIcon } from 'lucide-react';
import { FILLED_BUTTON } from '@/modules/chat/utils/filledButton';
import { resources } from '@/resources';
import { IconButton } from '@/shared/components/ui/icon-button';
import { cn } from '@/shared/utils/cn';

export const SendButton = ({ isLoading, message }: { isLoading: boolean; message: string }) => (
  <IconButton
    type="submit"
    size="icon"
    label={resources.chat.composer.send}
    className={cn(
      FILLED_BUTTON,
      'disabled:bg-border-strong disabled:text-muted-foreground disabled:opacity-100',
    )}
    disabled={!message.trim() || isLoading}
  >
    <ArrowUpIcon className="size-4" />
  </IconButton>
);
