import { CheckIcon, CopyIcon, RefreshCwIcon } from 'lucide-react';
import { MessageSource } from '@/modules/chat/components/message/MessageSource';
import { MetaSeparator } from '@/modules/chat/components/message/MetaSeparator';
import type { ChatMessageProps } from '@/modules/chat/types/types';
import { resources } from '@/resources';
import { IconButton } from '@/shared/components/ui/icon-button';
import { useCopyToClipboard } from '@/shared/hooks/useCopyToClipboard';
import { formatTokens } from '@/shared/utils/format/tokens';
import { formatUsd } from '@/shared/utils/format/money';

const { meta } = resources.chat;

/** Copy, regenerate and how the answer was made; it shows on hover and while focus is inside. */
export const MessageMeta = ({ message, onRegenerate }: ChatMessageProps) => {
  const { copy, copied } = useCopyToClipboard();
  const { runId, model, tokenCount, estimatedCostUsd } = message;

  return (
    <div
      data-slot="message-meta-row"
      className="-ml-1.5 mt-0.5 flex max-sm:-ml-2.5 h-[26px] items-center gap-0.5 text-xs whitespace-nowrap text-faint opacity-0 transition-opacity group-focus-within/message:opacity-100 group-hover/message:opacity-100 focus-within:opacity-100 [@media(hover:none)]:opacity-100"
    >
      {message.content && (
        <IconButton
          variant="ghost"
          size="icon-xs"
          label={resources.common.copy}
          onClick={() => void copy(message.content)}
        >
          {copied ? <CheckIcon className="size-3.5" /> : <CopyIcon className="size-3.5" />}
        </IconButton>
      )}
      {onRegenerate && (
        <IconButton
          variant="ghost"
          size="icon-xs"
          label={meta.regenerate}
          onClick={onRegenerate}
          className="max-sm:-ml-2.5"
        >
          <RefreshCwIcon className="size-3.5" />
        </IconButton>
      )}
      <MessageSource runId={runId} model={model} />
      {tokenCount != null && (
        <>
          <MetaSeparator />
          <span className="text-sm tabular-nums max-sm:text-xs">
            {meta.tokens(formatTokens(tokenCount))}
          </span>
        </>
      )}
      {estimatedCostUsd != null && (
        <>
          <MetaSeparator />
          <span className="text-sm tabular-nums max-sm:text-xs">
            {meta.cost(formatUsd(estimatedCostUsd))}
          </span>
        </>
      )}
    </div>
  );
};
