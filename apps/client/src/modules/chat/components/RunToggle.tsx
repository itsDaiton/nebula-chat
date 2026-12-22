import { WorkflowIcon } from 'lucide-react';
import { useRunMode } from '@/modules/chat/hooks/useRunMode';
import { resources } from '@/resources';
import { Button } from '@/shared/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/components/ui/tooltip';
import { cn } from '@/shared/utils/cn';

const { run, clarify } = resources.chat;

const blockText = { guest: run.guest, answering: clarify.answerHint, locked: run.locked };

/** Picks a new chat's Reply mode, then shows the Session's; disabled for a Guest, in a Session and while a Run waits, with why. */
export const RunToggle = () => {
  const { replyMode, block, toggleRunMode } = useRunMode();
  const isRun = replyMode === 'run';

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type="button"
            variant={isRun ? 'default' : 'outline'}
            size="sm"
            disabled={block !== null}
            focusableWhenDisabled
            aria-pressed={isRun}
            onClick={toggleRunMode}
            className={cn(
              'h-7 rounded-full px-2.5 text-[12.5px]',
              !isRun && (block ? 'border-dashed text-faint' : 'text-muted-foreground'),
            )}
          />
        }
      >
        <WorkflowIcon className="size-3.5" />
        {run.label}
      </TooltipTrigger>
      <TooltipContent>{block ? blockText[block] : run.hint}</TooltipContent>
    </Tooltip>
  );
};
