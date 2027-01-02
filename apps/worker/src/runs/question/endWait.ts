import type { BaseCheckpointSaver } from '@langchain/langgraph';
import type { ClarifyingQuestionTimeoutJob, RunJob } from '@nebula-chat/contracts';
import { componentLogger, logEvent } from '@nebula-chat/otel';
import type { Logger } from '@nebula-chat/otel';
import { publishLiveEvent } from '@worker/live/publishLiveEvent';
import type { LivePublisher } from '@worker/live/publishLiveEvent';
import { timeoutStreamId } from '@worker/runs/steps/stepId';
import type { WaitingRunStore } from '@worker/runs/stores/waitingStore';

export type EndWaitDeps = {
  runs: WaitingRunStore;
  checkpointer: BaseCheckpointSaver;
  /** Whether the Run's User asked to stop it while it waited. */
  isCancelled: (runId: string) => Promise<boolean>;
  enqueueRun: (job: RunJob) => Promise<void>;
  pubsub: LivePublisher;
  logger: Logger;
};

// Settles exactly once against an answer: whoever moves the Run out of `waiting` first wins.
// A job for an earlier question settles nothing: the Run has moved on to another wait.
export const endClarifyingWait = async (
  { runId, questionMessageId, keyRefs }: ClarifyingQuestionTimeoutJob,
  { runs, checkpointer, isCancelled, enqueueRun, pubsub, logger }: EndWaitDeps,
): Promise<void> => {
  const cancelled = await isCancelled(runId);
  const run = await runs.settleWaiting(
    runId,
    cancelled ? 'cancelled' : 'queued',
    questionMessageId,
  );
  const log = componentLogger(logger, 'chat');
  if (!run) {
    logEvent(
      log,
      'debug',
      'chat.run.wait.settled',
      { 'nebula.run.id': runId },
      'Wait already settled',
    );
    return;
  }
  if (cancelled) {
    // Its stream ended with the question, so no `endStream` tells the tabs.
    const event = { type: 'reply.changed', sessionId: run.sessionId } as const;
    await publishLiveEvent(pubsub, run.userId, event, logger);
    // Checkpoints are resume state, and this Run will not resume.
    await checkpointer.deleteThread(runId);
    logEvent(
      log,
      'info',
      'chat.run.completed',
      { 'nebula.run.id': runId, 'nebula.outcome': 'cancelled' },
      'Waiting Run cancelled by its User',
    );
    return;
  }
  await enqueueRun({
    ...run,
    runId,
    streamId: timeoutStreamId(runId),
    resume: { answerMessageId: null },
    ...(keyRefs && { keyRefs }),
  });
  logEvent(
    log,
    'info',
    'chat.run.wait.timed_out',
    { 'nebula.run.id': runId },
    'No answer in time; the Run carries on without it',
  );
};
