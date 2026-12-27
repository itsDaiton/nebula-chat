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

/** An icon that spells out Run while it is on. Picks a new chat's Reply mode, then shows the Session's; disabled for a Guest, in a Session and while a Run waits, with why. */
export const RunToggle = () => {
  // Not `block`: that also holds while the session loads, when a User must not be told to sign up.
  const { isGuest } = useAuth();
  const { replyMode, block, toggleRunMode } = useRunMode();
  const guestHintId = useId();
  const isRun = replyMode === 'run';

  const toggle = (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      aria-label={run.label}
      disabled={block !== null}
      focusableWhenDisabled
      aria-pressed={isRun}
      aria-describedby={isGuest ? guestHintId : undefined}
      onClick={toggleRunMode}
      className={cn(
        'h-7 gap-0 rounded-full transition-[color,background-color,padding] duration-200 max-sm:min-w-11',
        isRun ? 'bg-border-strong px-2.5 text-foreground' : 'px-1.5 text-muted-foreground',
        !isRun && block && 'text-faint',
      )}
    />
  );
  const label = (
    <>
      <WorkflowIcon className="size-4" />
      {/* Slides open, so switching it on is seen even at the edge of the eye. */}
      <span
        className={cn(
          'overflow-hidden transition-[max-width,opacity] duration-200',
          isRun ? 'max-w-10' : 'max-w-0 opacity-0',
        )}
      >
        <span className="pl-1.5">{run.label}</span>
      </span>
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
