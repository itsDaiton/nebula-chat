import { useId } from 'react';
import { WorkflowIcon } from 'lucide-react';
import { useAuth } from '@/modules/auth/hooks/useAuth';
import { RunGuestHint } from '@/modules/chat/components/RunGuestHint';
import { useRunMode } from '@/modules/chat/hooks/useRunMode';
import { resources } from '@/resources';
import { Button } from '@/shared/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/components/ui/tooltip';
import { cn } from '@/shared/utils/cn';

const { run, clarify } = resources.chat;

const blockText = { answering: clarify.answerHint, locked: run.locked };

/** Picks a new chat's Reply mode, then shows the Session's; disabled for a Guest, in a Session and while a Run waits, with why. */
export const RunToggle = () => {
  // Not `block`: that also holds while the session loads, when a User must not be told to sign up.
  const { isGuest } = useAuth();
  const { replyMode, block, toggleRunMode } = useRunMode();
  const guestHintId = useId();
  const isRun = replyMode === 'run';

  const toggle = (
    <Button
      type="button"
      variant={isRun ? 'default' : 'outline'}
      size="sm"
      disabled={block !== null}
      focusableWhenDisabled
      aria-pressed={isRun}
      aria-describedby={isGuest ? guestHintId : undefined}
      onClick={toggleRunMode}
      className={cn(
        'h-7 rounded-full px-2.5 text-sm',
        !isRun && ['bg-border', block ? 'text-faint' : 'text-muted-foreground'],
      )}
    />
  );
  const label = (
    <>
      <WorkflowIcon className="size-3.5" />
      {run.label}
    </>
  );

  return (
    <Tooltip disabled={block === 'guest'}>
      <TooltipTrigger render={toggle}>{label}</TooltipTrigger>
      {isGuest && <RunGuestHint id={guestHintId} />}
      {block !== 'guest' && <TooltipContent>{block ? blockText[block] : run.hint}</TooltipContent>}
    </Tooltip>
  );
};
