import { RUN_END_STATUSES, type RunEndStatus } from '@nebula-chat/contracts';
import type { RunStatus } from '@/libs/api/generated/model/runStatus';

const END_STATUSES: ReadonlySet<RunStatus> = new Set(RUN_END_STATUSES);

export const isRunEnded = (status: RunStatus): status is RunEndStatus => END_STATUSES.has(status);
