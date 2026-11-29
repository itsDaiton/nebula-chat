import type { Timed } from '@/modules/inspector/types/types';

/** How long a Run or Step took; null until it has both started and finished. */
export const runDurationMs = ({ startedAt, finishedAt }: Timed) =>
  startedAt && finishedAt ? Date.parse(finishedAt) - Date.parse(startedAt) : null;
