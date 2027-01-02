import type { Run } from '@/libs/api/generated/model/run';
import type { RunProgress } from '@/modules/chat/types/types';
import { isRunEnded } from '@/modules/runs/utils/isRunEnded';

/** A saved Run as the stream would have reported it, so the chat draws both with the same card. */
export const mapSavedRun = ({ status, steps, brief }: Run): RunProgress => ({
  status: isRunEnded(status) ? status : null,
  steps,
  brief,
});
