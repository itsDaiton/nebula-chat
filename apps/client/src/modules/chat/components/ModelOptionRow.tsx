import { LockIcon, StarIcon } from 'lucide-react';
import { formatCompactTokens } from '@/shared/utils/format/tokens';
import type { ModelOptionRowProps } from '@/modules/chat/types/types';
import { resources } from '@/resources';
import { RetiredBadge } from '@/modules/chat/components/RetiredBadge';
import { ProviderLogo, providerNames } from '@/shared/components/ProviderLogo';
import { CommandItem } from '@/shared/components/ui/command';
import { IconButton } from '@/shared/components/ui/icon-button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/components/ui/tooltip';
import { cn } from '@/shared/utils/cn';

const { modelPicker: text } = resources.chat;

export const ModelOptionRow = ({
  model,
  valuePrefix,
  isSelected,
  isFavorite,
  isRetired,
  lock,
  onSelect,
  onToggleFavorite,
}: ModelOptionRowProps) => {
  const isDimmed = isRetired || lock !== null;
  const content = (
    <>
      <span aria-hidden="true" className={cn(isDimmed && 'opacity-45')}>
        <ProviderLogo provider={model.provider} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[13px] leading-tight">{model.label}</span>
        <span className="truncate font-mono text-[10.5px] text-faint">{model.id}</span>
      </span>
      {isRetired && <RetiredBadge />}
      {!isRetired && lock && <LockIcon aria-hidden="true" className="size-3.5 text-faint" />}
      {!isRetired && !lock && (
        <>
          <IconButton
            type="button"
            variant="ghost"
            size="icon-xs"
            // Mouse only: a focused star would hand Enter to cmdk, which picks the Model instead.
            tabIndex={-1}
            label={isFavorite ? text.removeFavorite(model.label) : text.addFavorite(model.label)}
            onClick={(event) => {
              event.stopPropagation();
              onToggleFavorite(model.id);
            }}
            className={cn(
              'text-muted-foreground opacity-0 group-hover/command-item:opacity-100 group-data-[selected=true]/command-item:opacity-100 pointer-coarse:opacity-100',
              isFavorite && 'text-warning opacity-100 hover:text-warning',
            )}
          >
            <StarIcon className={cn('size-3', isFavorite && 'fill-current')} />
          </IconButton>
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
      data-locked={lock ? true : undefined}
      onSelect={() => {
        if (!lock) onSelect(model.id);
      }}
      className="h-[42px] gap-2.5 rounded-lg px-2.5 data-[disabled=true]:text-faint data-[disabled=true]:opacity-100 data-[locked=true]:text-faint"
    >
      {lock ? (
        <Tooltip>
          <TooltipTrigger render={<span className="flex min-w-0 flex-1 items-center gap-2.5" />}>
            {content}
          </TooltipTrigger>
          <TooltipContent side="left">
            {lock === 'sign-up' ? text.signUpToUse : text.verifyToUse}
          </TooltipContent>
        </Tooltip>
      ) : (
        content
      )}
    </CommandItem>
  );
};
