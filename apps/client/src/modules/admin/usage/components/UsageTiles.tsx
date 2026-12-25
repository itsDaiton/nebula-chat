import { AdminFigure } from '@/modules/admin/shared/components/AdminFigure';
import { AdminFigures } from '@/modules/admin/shared/components/AdminFigures';
import { usageTiles } from '@/modules/admin/usage/utils/usageTiles';
import type { UsageTilesProps } from '@/modules/admin/usage/types/types';
import { resources } from '@/resources';

const text = resources.admin.usage;

export const UsageTiles = ({ totals, tab }: UsageTilesProps) => (
  <AdminFigures>
    {(totals ? usageTiles(totals, tab) : []).map((tile) => (
      <AdminFigure
        key={tile.id}
        label={text.tiles[tile.id]}
        value={tile.value}
        delta={tile.delta}
        active={tile.id === tab}
      />
    ))}
  </AdminFigures>
);
