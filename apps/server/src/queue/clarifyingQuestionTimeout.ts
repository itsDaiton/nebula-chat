import {
  CLARIFYING_QUESTION_TIMEOUT_QUEUE,
  clarifyingQuestionTimeoutJobId,
} from '@nebula-chat/contracts';
import { queue } from '@server/queue/queues';
import { pingWorker } from '@server/queue/workerPing';
import type { RequestLogger } from '@server/utils/requestLogger';

// The job may already be active or gone, which means the wait has ended: nothing to remove or promote.
const timeoutJob = async (runId: string) =>
  queue(CLARIFYING_QUESTION_TIMEOUT_QUEUE).getJob(clarifyingQuestionTimeoutJobId(runId));

/** Drops a Run's timeout job once its answer has settled the wait. */
export const removeClarifyingQuestionTimeout = async (runId: string): Promise<void> => {
  try {
    await (await timeoutJob(runId))?.remove();
  } catch {
    // An active job finds the Run no longer waiting and does nothing.
  }
};

/** Makes a waiting Run's timeout job fire now, so the worker ends it `cancelled`; pings a sleeping worker. */
export const promoteClarifyingQuestionTimeout = async (
  runId: string,
  logger: RequestLogger,
): Promise<void> => {
  try {
    await (await timeoutJob(runId))?.promote();
  } catch {
    // Not delayed any more: the wait has already ended.
  }
  void pingWorker(logger);
};
