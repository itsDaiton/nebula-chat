import { WorkflowIcon } from 'lucide-react';
import { useAuth } from '@/modules/auth/hooks/useAuth';
import { useRunMode } from '@/modules/chat/hooks/useRunMode';
import { getGreeting } from '@/modules/chat/utils/greeting';
import { resources } from '@/resources';
import type { ChatEmptyStateProps } from '@/modules/chat/types/types';
import { Button } from '@/shared/components/ui/button';
import { useNow } from '@/shared/hooks/useNow';

export const ChatEmptyState = ({ sessionId }: ChatEmptyStateProps) => {
  const { user, isGuest } = useAuth();
  const { replyMode, toggleRunMode } = useRunMode();
  const now = useNow();
  const runHint = resources.chat.runHint[replyMode === 'run' ? 'on' : 'off'];

  if (sessionId) {
    return (
      <div className="flex shrink-0 flex-col items-center gap-2 px-5 pb-9 text-center">
        <p className="text-lg font-medium">{resources.chat.emptySession}</p>
        <p className="text-base text-muted-foreground">{resources.chat.emptySessionHint}</p>
      </div>
    );
  }

  return (
    <div className="star-clearing mx-auto shrink-0 px-5 text-center [--clearing:var(--panel)] sm:px-20">
      <h1 className="text-2xl leading-[1.1] font-medium tracking-[-0.04em] sm:text-3xl">
        {getGreeting(new Date(now), isGuest ? null : user?.name)}
      </h1>
      {/* Until the User is known the line keeps its place unseen: it differs for a Guest. */}
      <p
        className="mt-2 mb-5.5 text-base text-muted-foreground max-sm:min-h-[2lh]"
        style={{ visibility: user ? undefined : 'hidden' }}
      >
        {isGuest ? (
          resources.chat.guestHint
        ) : (
          <>
            <WorkflowIcon aria-hidden className="mr-1.5 inline-block size-3.5 align-[-2px]" />
            <Button
              type="button"
              variant="link"
              onClick={toggleRunMode}
              className="h-auto p-0 text-base font-normal text-foreground-secondary underline decoration-faint hover:text-foreground"
            >
              {runHint.action}
            </Button>{' '}
            {runHint.rest}
          </>
        )}
      </p>
    </div>
  );
};
