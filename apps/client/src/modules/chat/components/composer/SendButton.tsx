import { ArrowUpIcon } from 'lucide-react';
import { FILLED_BUTTON } from '@/modules/chat/utils/composer/filledButton';
import { resources } from '@/resources';
import { IconButton } from '@/shared/components/ui/icon-button';
import { cn } from '@/shared/utils/cn';

export const SendButton = ({ disabled }: { disabled: boolean }) => (
  <IconButton
    type="submit"
    size="icon"
    label={resources.chat.composer.send}
    className={cn(
      FILLED_BUTTON,
      'disabled:bg-border-strong disabled:text-muted-foreground disabled:opacity-100',
    )}
    disabled={disabled}
  >
    <ArrowUpIcon className="size-4" />
  </IconButton>
);
