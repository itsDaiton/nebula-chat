import {
  CLARIFYING_QUESTION_TIMEOUT_QUEUE,
  clarifyingQuestionTimeoutJobId,
} from '@nebula-chat/contracts';
import { logEvent } from '@nebula-chat/otel';
import { queue } from '@server/queue/queues';
import { pingWorker } from '@server/queue/workerPing';
import type { RequestLogger } from '@server/utils/http/requestLogger';

// The job may already be active or gone, which means the wait has ended: nothing to remove or promote.
// BullMQ reports that race as an error naming a lock or a state; any other failure is logged, never swallowed.
const isEndedWait = (err: unknown): boolean =>
  err instanceof Error && /locked|delayed|not exist|missing/i.test(err.message);

const tolerate = (err: unknown, logger: RequestLogger, what: string): void => {
  if (isEndedWait(err)) return;
  logEvent(
    logger,
    'warn',
    'job.queue.failed',
    { err },
    `Clarifying question timeout job: ${what} failed`,
  );
};

const timeoutJob = async (questionMessageId: string) =>
  queue(CLARIFYING_QUESTION_TIMEOUT_QUEUE).getJob(
    clarifyingQuestionTimeoutJobId(questionMessageId),
  );

/** Drops a question's timeout job once its answer has settled the wait. */
export const removeClarifyingQuestionTimeout = async (
  questionMessageId: string,
  logger: RequestLogger,
): Promise<void> => {
  try {
    await (await timeoutJob(questionMessageId))?.remove();
  } catch (err) {
    // An active job finds the Run no longer waiting and does nothing.
    tolerate(err, logger, 'remove');
  }
};

/** Makes the timeout job of a waiting Run's question fire now, so the worker ends it `cancelled`; pings a sleeping worker. */
export const promoteClarifyingQuestionTimeout = async (
  questionMessageId: string,
  logger: RequestLogger,
): Promise<void> => {
  try {
    await (await timeoutJob(questionMessageId))?.promote();
  } catch (err) {
    // Not delayed any more: the wait has already ended.
    tolerate(err, logger, 'promote');
  }
  void pingWorker(logger);
};
