import { Figure } from '@/modules/admin/shared/components/figures/Figure';
import { Figures } from '@/modules/admin/shared/components/figures/Figures';
import { usageTiles } from '@/modules/admin/usage/utils/usageTiles';
import type { UsageTilesProps } from '@/modules/admin/usage/types/types';
import { resources } from '@/resources';

const text = resources.admin.usage;

export const UsageTiles = ({ totals, tab }: UsageTilesProps) => (
  <Figures>
    {(totals ? usageTiles(totals, tab) : []).map((tile) => (
      <Figure
        key={tile.id}
        label={text.tiles[tile.id]}
        value={tile.value}
        delta={tile.delta}
        active={tile.id === tab}
      />
    ))}
  </Figures>
);
