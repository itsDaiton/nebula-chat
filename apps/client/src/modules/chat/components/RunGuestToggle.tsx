import { useId } from 'react';
import { Link } from '@tanstack/react-router';
import { WorkflowIcon } from 'lucide-react';
import { resources } from '@/resources';
import { Button } from '@/shared/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/components/ui/popover';

const { run } = resources.chat;

/** The Run toggle of a Guest, who cannot use it: hover, a tap or Enter says why, with the way to an account. */
export const RunGuestToggle = () => {
  const hintId = useId();

  return (
    // Not a tooltip, which cannot hold a link.
    <Popover>
      <PopoverTrigger
        openOnHover
        delay={0}
        closeDelay={150}
        render={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={run.label}
            // Not `disabled`, which would also stop a tap from opening the hint.
            aria-disabled
            aria-pressed={false}
            aria-describedby={hintId}
            className="h-7 rounded-full px-1.5 text-faint max-sm:min-w-11"
          />
        }
      >
        <WorkflowIcon className="size-4" />
      </PopoverTrigger>
      <span id={hintId} hidden>
        {run.guest}
      </span>
      <PopoverContent
        side="top"
        className="flex w-fit items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm"
      >
        {run.guest}
        <Link
          to="/auth"
          className="font-medium underline decoration-faint underline-offset-3 hover:decoration-foreground max-sm:flex max-sm:min-h-11 max-sm:items-center"
        >
          {resources.account.signUp}
        </Link>
      </PopoverContent>
    </Popover>
  );
};
