import { WorkflowIcon } from 'lucide-react';
import { useAuth } from '@/modules/auth/hooks/useAuth';
import { getGreeting } from '@/modules/chat/utils/greeting';
import { resources } from '@/resources';
import type { ChatEmptyStateProps } from '@/modules/chat/types/types';
import { useNow } from '@/shared/hooks/useNow';

export const ChatEmptyState = ({ sessionId }: ChatEmptyStateProps) => {
  const { user, isGuest } = useAuth();
  const now = useNow();

  if (sessionId) {
    return (
      <div className="flex shrink-0 flex-col items-center gap-2 px-5 pb-9 text-center">
        <p className="text-lg font-medium">{resources.chat.emptySession}</p>
        <p className="text-base text-muted-foreground">{resources.chat.emptySessionHint}</p>
      </div>
    );
  }

  return (
    <div className="shrink-0 px-5 text-center">
      <h1 className="text-2xl leading-[1.1] font-medium tracking-[-0.04em] sm:text-3xl">
        {getGreeting(new Date(now), isGuest ? null : user?.name)}
      </h1>
      {/* Until the User is known the line keeps its place unseen: it differs for a Guest. */}
      <p
        className="mt-2 mb-5.5 text-base text-muted-foreground"
        style={{ visibility: user ? undefined : 'hidden' }}
      >
        {!isGuest && (
          <WorkflowIcon aria-hidden className="mr-1.5 inline-block size-3.5 align-[-2px]" />
        )}
        {isGuest ? resources.chat.guestHint : resources.chat.hint}
      </p>
    </div>
  );
};
