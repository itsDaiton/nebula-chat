import { LockIcon } from 'lucide-react';
import { formatCompactTokens } from '@/shared/utils/format/tokens';
import { HighlightedText } from '@/shared/components/HighlightedText';
import { FavoriteModelButton } from '@/modules/chat/components/FavoriteModelButton';
import type { ModelOptionRowProps } from '@/modules/chat/types/types';
import { MODEL_BLOCK_TEXT } from '@/modules/chat/utils/modelBlockText';
import { RetiredBadge } from '@/modules/chat/components/RetiredBadge';
import { ProviderLogo, providerNames } from '@/shared/components/ProviderLogo';
import { CommandItem } from '@/shared/components/ui/command';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/components/ui/tooltip';
import { cn } from '@/shared/utils/cn';

export const ModelOptionRow = ({
  model,
  valuePrefix,
  isSelected,
  isFavorite,
  block,
  query,
  onSelect,
  onToggleFavorite,
}: ModelOptionRowProps) => {
  const isRetired = block === 'retired';
  const isLocked = block !== null && !isRetired;
  const content = (
    <>
      <span aria-hidden="true" className={cn(block && 'opacity-45')}>
        <ProviderLogo provider={model.provider} />
      </span>
      <span className={cn('flex min-w-0 flex-1 flex-col', isRetired && 'opacity-60')}>
        <span className="truncate text-sm leading-tight">
          <HighlightedText text={model.label} query={query} />
        </span>
        <span className="truncate text-2xs text-faint">{model.id}</span>
      </span>
      {isRetired && <RetiredBadge />}
      {isLocked && <LockIcon aria-hidden="true" className="size-3.5 text-faint" />}
      {!block && (
        <>
          <FavoriteModelButton
            model={model}
            isFavorite={isFavorite}
            onToggleFavorite={onToggleFavorite}
          />
          <span className="w-8 shrink-0 text-right text-2xs text-muted-foreground tabular-nums">
            {formatCompactTokens(model.contextWindow)}
          </span>
        </>
      )}
    </>
  );

  return (
    <CommandItem
      value={`${valuePrefix}${model.id}`}
      keywords={[model.label, providerNames[model.provider]]}
      data-checked={isSelected}
      disabled={isRetired}
      // Not `disabled` (cmdk owns aria-disabled, and it drops pointer events): the tooltip saying what unlocks it needs them.
      data-locked={isLocked || undefined}
      onSelect={() => {
        if (!block) onSelect(model.id);
      }}
      className="h-[42px] gap-2.5 rounded-md px-2.5 data-[disabled=true]:text-faint data-[disabled=true]:opacity-100 data-[disabled=true]:data-[selected=true]:bg-transparent data-[disabled=true]:data-[selected=true]:text-faint data-[locked=true]:cursor-default data-[locked=true]:text-faint data-[locked=true]:data-[selected=true]:text-faint"
    >
      {isLocked ? (
        <Tooltip>
          <TooltipTrigger render={<span className="flex min-w-0 flex-1 items-center gap-2.5" />}>
            {content}
          </TooltipTrigger>
          <TooltipContent side="left">{MODEL_BLOCK_TEXT[block]}</TooltipContent>
        </Tooltip>
      ) : (
        content
      )}
    </CommandItem>
  );
};
