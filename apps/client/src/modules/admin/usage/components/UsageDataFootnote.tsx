import type { UsageDataFootnoteProps } from '@/modules/admin/usage/types/types';
import { resources } from '@/resources';

const text = resources.admin.usage;

export const UsageDataFootnote = ({ note, asTable, onToggle }: UsageDataFootnoteProps) => (
  <p className="pt-3 pb-6 text-sm text-muted-foreground">
    {note}{' '}
    <button
      type="button"
      aria-pressed={asTable}
      className="items-center underline max-sm:flex max-sm:min-h-11 max-sm:w-fit underline-offset-2 hover:text-foreground"
      onClick={onToggle}
    >
      {asTable ? text.viewAsChart : text.viewAsTable}
    </button>
  </p>
);
