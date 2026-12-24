import { ChevronDownIcon, ChevronRightIcon } from 'lucide-react';
import type { RunCardToggleProps } from '@/modules/chat/types/types';
import { resources } from '@/resources';

const { run: text } = resources.chat;

/** The card's chevron: it opens the Steps in place and selects nothing. */
export const RunCardToggle = ({ isExpanded, onToggle }: RunCardToggleProps) => {
  const Chevron = isExpanded ? ChevronDownIcon : ChevronRightIcon;

  return (
    <button
      type="button"
      aria-expanded={isExpanded}
      aria-label={isExpanded ? text.collapse : text.expand}
      onClick={onToggle}
      className="-my-1 -mr-1 flex size-6 shrink-0 items-center justify-center rounded-sm text-muted-foreground hover:bg-border-strong max-sm:-my-3 max-sm:-mr-3 max-sm:size-11"
    >
      <Chevron className="size-4" />
    </button>
  );
};
