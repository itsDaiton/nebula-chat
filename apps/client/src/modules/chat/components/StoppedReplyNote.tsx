import { RefreshCwIcon, SquareIcon } from 'lucide-react';
import type { StoppedReplyNoteProps } from '@/modules/chat/types/types';
import { resources } from '@/resources';
import { Button } from '@/shared/components/ui/button';
import { cn } from '@/shared/utils/cn';

const { stopped } = resources.chat;

/** What a stopped reply leaves behind: the server persists nothing for an empty one, so this note says why there is no answer. */
export const StoppedReplyNote = ({ onRetry, hasReply }: StoppedReplyNoteProps) => (
  <div className={cn('flex items-center gap-2 text-sm text-muted-foreground', hasReply && '-mt-5')}>
    <SquareIcon aria-hidden className="size-3" />
    <span>{stopped.note}</span>
    {onRetry && (
      <Button variant="secondary" size="sm" className="ml-1.5" onClick={onRetry}>
        <RefreshCwIcon />
        {stopped.retry}
      </Button>
    )}
  </div>
);
