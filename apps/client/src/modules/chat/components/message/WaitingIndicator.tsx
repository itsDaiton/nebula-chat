import { LoaderCircleIcon } from 'lucide-react';
import { useWaitingPhrase } from '@/modules/chat/hooks/run/useWaitingPhrase';
import { resources } from '@/resources';

export const WaitingIndicator = () => {
  const phrase = useWaitingPhrase();
  return (
    <output
      aria-label={resources.chat.waitingForReply}
      className="mb-[26px] flex animate-in fade-in duration-300 items-center gap-2 py-1 text-muted-foreground"
    >
      <LoaderCircleIcon className="size-4 animate-spin" aria-hidden />
      <span className="waiting-phrase" aria-hidden>
        {phrase}
      </span>
    </output>
  );
};
