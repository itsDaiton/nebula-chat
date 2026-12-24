import { ChevronDownIcon, ChevronRightIcon } from 'lucide-react';
import type { RunCardToggleProps } from '@/modules/chat/types/types';
import { resources } from '@/resources';
import { IconButton } from '@/shared/components/ui/icon-button';

const { run: text } = resources.chat;

/** The card's chevron: it opens the Steps in place and selects nothing. */
export const RunCardToggle = ({ isExpanded, onToggle }: RunCardToggleProps) => {
  const Chevron = isExpanded ? ChevronDownIcon : ChevronRightIcon;

  return (
    <IconButton
      variant="ghost"
      size="icon"
      label={isExpanded ? text.collapse : text.expand}
      aria-expanded={isExpanded}
      onClick={onToggle}
      className="-my-1 -mr-1 size-6 rounded-sm text-muted-foreground hover:bg-border-strong aria-expanded:not-hover:bg-transparent max-sm:-my-3 max-sm:-mr-3"
    >
      <Chevron />
    </IconButton>
  );
};
