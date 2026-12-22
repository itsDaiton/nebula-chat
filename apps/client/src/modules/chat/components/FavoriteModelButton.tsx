import { StarIcon } from 'lucide-react';
import type { FavoriteModelButtonProps } from '@/modules/chat/types/types';
import { resources } from '@/resources';
import { IconButton } from '@/shared/components/ui/icon-button';
import { cn } from '@/shared/utils/cn';

const { modelPicker: text } = resources.chat;

export const FavoriteModelButton = ({
  model,
  isFavorite,
  onToggleFavorite,
}: FavoriteModelButtonProps) => (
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
);
