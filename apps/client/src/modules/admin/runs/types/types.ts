import type { runsSearchSchema } from '@/modules/admin/runs/utils/runsSearch';
import type { z } from 'zod';
import type { ListAllRunsSortBy } from '@/libs/api/generated/model/listAllRunsSortBy';

/** What the Runs table's URL holds: filters, sort, the page cursor and the open Run. */
export type RunsSearch = z.infer<typeof runsSearchSchema>;

export type RunFiltersProps = {
  search: RunsSearch;
  onChange: (patch: Partial<RunsSearch>) => void;
};

export type RunSortHeaderProps = { column: ListAllRunsSortBy; label: string; alignRight?: boolean };

export type RunTokensProps = { used: number; budget: number | null };

export type RunDetailPanelProps = { onClose: () => void };
