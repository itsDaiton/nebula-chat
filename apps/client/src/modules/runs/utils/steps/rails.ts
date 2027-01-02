import type { StepRow } from '@/modules/runs/types/types';

/** The depths whose line runs on past this row, because a later Step hangs off the same parent there. */
export const stepRails = (rows: StepRow[], index: number) => {
  const later = rows.slice(index + 1);
  return Array.from({ length: rows[index]?.depth ?? 0 }, (_, i) => i + 1).filter(
    (level) => later.find(({ depth }) => depth <= level)?.depth === level,
  );
};
