import { LockIcon } from 'lucide-react';
import { formatCompactTokens } from '@/shared/utils/format/tokens';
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
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[13px] leading-tight">{model.label}</span>
        <span className="truncate font-mono text-[10.5px] text-faint">{model.id}</span>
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
          <span className="font-mono text-[11px] text-muted-foreground">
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
      className="h-[42px] gap-2.5 rounded-lg px-2.5 data-[disabled=true]:text-faint data-[disabled=true]:opacity-100 data-[locked=true]:text-faint"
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
