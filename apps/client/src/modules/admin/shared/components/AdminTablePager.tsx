import type { AdminTablePagerProps } from '@/modules/admin/shared/types/types';
import { resources } from '@/resources';
import { Button } from '@/shared/components/ui/button';

const text = resources.admin.table;

/** The strip under an admin table: how many rows show, and Previous and Next by cursor. */
export const AdminTablePager = ({
  shown,
  nextCursor,
  canPrevious,
  onPrevious,
  onNext,
}: AdminTablePagerProps) => {
  // Nothing to page through, unless an earlier page led here.
  if (!shown && !canPrevious) return null;

  return (
    <nav
      aria-label={text.pagination}
      className="flex shrink-0 items-center justify-between px-6 py-2.5 max-sm:px-4 text-xs text-muted-foreground"
    >
      <span>{shown === undefined ? null : text.showing(shown)}</span>
      <div className="flex gap-2">
        <Button
          variant={canPrevious ? 'outline' : 'ghost'}
          size="sm"
          disabled={!canPrevious}
          onClick={onPrevious}
        >
          {text.previous}
        </Button>
        <Button
          variant={nextCursor ? 'outline' : 'ghost'}
          size="sm"
          disabled={!nextCursor}
          onClick={() => nextCursor && onNext(nextCursor)}
        >
          {text.next}
        </Button>
      </div>
    </nav>
  );
};
