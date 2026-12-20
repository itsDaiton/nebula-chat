import { ChevronDownIcon, StarIcon } from 'lucide-react';
import type { Model } from '@/libs/api/generated/model/model';
import { ModelOptionRow } from '@/modules/chat/components/ModelOptionRow';
import { RetiredBadge } from '@/modules/chat/components/RetiredBadge';
import { useIsModelRetired } from '@/modules/chat/hooks/useIsModelRetired';
import { useModelLock } from '@/modules/chat/hooks/useModelLock';
import { useFavoriteModelsStore } from '@/modules/chat/stores/useFavoriteModelsStore';
import { groupByProvider } from '@/modules/chat/utils/groupByProvider';
import { useModelPickerStore } from '@/modules/chat/stores/useModelPickerStore';
import { findModel, useModelCatalog } from '@/shared/hooks/useModelCatalog';
import type { ModelSelectProps } from '@/modules/chat/types/types';
import { resources } from '@/resources';
import { ProviderLogo, providerNames } from '@/shared/components/ProviderLogo';
import { Button } from '@/shared/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandList,
} from '@/shared/components/ui/command';
import { KeyHintsFooter } from '@/shared/components/KeyHintsFooter';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/components/ui/popover';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/components/ui/tooltip';
import { cn } from '@/shared/utils/cn';

const groupClass =
  'p-0 **:[[cmdk-group-heading]]:px-2 **:[[cmdk-group-heading]]:pt-2 **:[[cmdk-group-heading]]:pb-1 **:[[cmdk-group-heading]]:text-[11px] **:[[cmdk-group-heading]]:text-faint';

// cmdk values must be unique and are fuzzy-matched, so the prefix is a character nobody types.
const FAVORITE_VALUE_PREFIX = '★';

const { modelPicker: text } = resources.chat;

export const ModelSelect = ({ selectedModel, onModelChange, disabled }: ModelSelectProps) => {
  const { isOpen, search, setOpen, setSearch } = useModelPickerStore();
  const { models, isPending, isError, refetch } = useModelCatalog();
  const current = findModel(models, selectedModel);
  const { favorites, toggleFavorite } = useFavoriteModelsStore();
  const isRetired = useIsModelRetired();
  const lockOf = useModelLock();
  // A stored id the catalog no longer serves is skipped, not pruned: it returns with the Model.
  const favoriteOptions = favorites.flatMap((id) => findModel(models, id) ?? []);

  const renderRow = (model: Model, valuePrefix = '') => (
    <ModelOptionRow
      key={`${valuePrefix}${model.id}`}
      model={model}
      valuePrefix={valuePrefix}
      isSelected={model.id === selectedModel}
      isFavorite={favorites.includes(model.id)}
      isRetired={isRetired(model.id)}
      lock={lockOf(model.id)}
      onSelect={(modelId) => {
        onModelChange(modelId);
        setOpen(false);
      }}
      onToggleFavorite={toggleFavorite}
    />
  );

  const triggerClass =
    'group h-7 gap-1.5 rounded-full px-2.5 text-[12.5px] text-foreground-secondary aria-expanded:bg-hover aria-expanded:text-foreground';
  const triggerContent = (
    <>
      {current && <ProviderLogo provider={current.provider} className="size-3.5" />}
      {current?.label ?? selectedModel}
      {isRetired(selectedModel) && <RetiredBadge />}
      <ChevronDownIcon className="size-3.5 transition-transform group-aria-expanded:rotate-180" />
    </>
  );

  if (disabled) {
    return (
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled
              focusableWhenDisabled
              className={cn(triggerClass, 'text-faint')}
            />
          }
        >
          {triggerContent}
        </TooltipTrigger>
        <TooltipContent>{resources.chat.run.modelUnused}</TooltipContent>
      </Tooltip>
    );
  }

  return (
    <Popover open={isOpen} onOpenChange={setOpen}>
      <PopoverTrigger
        render={<Button type="button" variant="ghost" size="sm" className={triggerClass} />}
      >
        {triggerContent}
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="end"
        sideOffset={8}
        className="w-95 max-w-[calc(100vw-2rem)]"
      >
        {models.length === 0 && isPending && (
          <p className="px-3.5 py-4 text-[12.5px] text-faint">{text.loading}</p>
        )}
        {models.length === 0 && isError && (
          <div className="flex items-center justify-between gap-3 px-3.5 py-3 text-[12.5px] text-faint">
            <p>{text.error}</p>
            <Button type="button" variant="secondary" size="sm" onClick={() => void refetch()}>
              {text.retry}
            </Button>
          </div>
        )}
        {models.length > 0 && (
          <Command defaultValue={selectedModel} className="p-0">
            <CommandInput
              autoFocus
              value={search}
              onValueChange={setSearch}
              placeholder={text.search}
            />
            <CommandList className="px-1.5 pt-1 pb-1.5">
              <CommandEmpty className="py-4 text-[12.5px] text-faint">
                {text.empty(search)}
              </CommandEmpty>
              {favoriteOptions.length > 0 && (
                <CommandGroup
                  className={groupClass}
                  heading={
                    <span className="flex items-center gap-1.5">
                      <StarIcon aria-hidden="true" className="size-3" />
                      {text.favorites}
                    </span>
                  }
                >
                  {favoriteOptions.map((model) => renderRow(model, FAVORITE_VALUE_PREFIX))}
                </CommandGroup>
              )}
              {groupByProvider(models).map(([provider, group]) => (
                <CommandGroup
                  key={provider}
                  className={groupClass}
                  heading={
                    <span className="flex items-center gap-1.5">
                      <span aria-hidden="true">
                        <ProviderLogo provider={provider} className="size-3" />
                      </span>
                      {providerNames[provider]}
                    </span>
                  }
                >
                  {group.map((model) => renderRow(model))}
                </CommandGroup>
              ))}
            </CommandList>
            <KeyHintsFooter
              hints={[
                { keys: ['↑', '↓'], label: text.move },
                { keys: ['↵'], label: text.select },
              ]}
              trailing={text.contextSize}
            />
          </Command>
        )}
      </PopoverContent>
    </Popover>
  );
};
