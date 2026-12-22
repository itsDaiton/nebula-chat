import type { RunJob } from '@nebula-chat/contracts';
import { componentLogger, logEvent } from '@nebula-chat/otel';
import type { Logger } from '@nebula-chat/otel';
import { endStream } from '@worker/replies/replyStream';
import type { ReplyStreamWriter } from '@worker/replies/replyStream';
import type { ClarifyingQuestion } from '@worker/runs/askUserTool';
import type { RunStore } from '@worker/runs/runStore';

type PauseDeps = {
  runs: RunStore;
  stream: ReplyStreamWriter;
  logger: Logger;
  /** Schedules the delayed job that ends the Run's wait for an answer. */
  scheduleQuestionTimeout: (
    runId: string,
    questionMessageId: string,
    keyRefs: RunJob['keyRefs'],
  ) => Promise<void>;
};

// The job completes normally: a pause is not an error, and the Run holds no job while it waits.
export const pauseForAnswer = async (
  job: RunJob,
  { questionMessageId, question }: ClarifyingQuestion,
  tokensUsed: number,
  { runs, stream, logger, scheduleQuestionTimeout }: PauseDeps,
  startMs: number,
): Promise<void> => {
  // Scheduled either way: the job id names the question, and a job that finds the Run settled does nothing.
  await runs.markWaiting(job.runId, tokensUsed);
  await stream.append(job.streamId, {
    type: 'run-waiting',
    runId: job.runId,
    questionMessageId,
    question,
  });
  await endStream(job.streamId, { type: 'end' }, stream);
  await scheduleQuestionTimeout(job.runId, questionMessageId, job.keyRefs);
  logEvent(
    componentLogger(logger, 'chat'),
    'info',
    'chat.run.waiting',
    { 'nebula.run.id': job.runId, 'nebula.duration_ms': Date.now() - startMs },
    `Run waiting for an answer · ${tokensUsed} tokens`,
  );
};
