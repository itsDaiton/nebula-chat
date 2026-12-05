import { RUN_END_STATUSES } from '@nebula-chat/contracts';
import type { Run } from '@/libs/api/generated/model/run';
import type { RunProgress } from '@/modules/chat/types/types';

const END_STATUSES: ReadonlySet<Run['status']> = new Set(RUN_END_STATUSES);

/** A saved Run as the stream would have reported it, so the chat draws both with the same card. */
export const mapSavedRun = ({ status, steps }: Run): RunProgress => ({
  status: END_STATUSES.has(status) ? (status as NonNullable<RunProgress['status']>) : null,
  steps,
});
