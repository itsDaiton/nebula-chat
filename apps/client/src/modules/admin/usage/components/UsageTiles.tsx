import { AdminDelta } from '@/modules/admin/shared/components/AdminDelta';
import { usageTiles } from '@/modules/admin/usage/utils/usageTiles';
import type { UsageTilesProps } from '@/modules/admin/usage/types/types';
import { resources } from '@/resources';

const text = resources.admin.usage;

export const UsageTiles = ({ totals, tab }: UsageTilesProps) => (
  <div className="grid grid-cols-2 gap-2.5 px-5 pb-4 sm:grid-cols-3 xl:grid-cols-6">
    {(totals ? usageTiles(totals, tab) : []).map((tile) => (
      <div
        key={tile.id}
        role="group"
        aria-label={text.tiles[tile.id]}
        className="rounded-xl border border-border bg-panel px-3.5 py-3"
      >
        <div className="text-xs text-muted-foreground">{text.tiles[tile.id]}</div>
        <div className="mt-1.5 font-mono text-[22px] font-medium tracking-[-0.03em] tabular-nums">
          {tile.value}
        </div>
        <AdminDelta delta={tile.delta} />
      </div>
    ))}
  </div>
);
