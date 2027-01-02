import type { DbTransaction } from '@nebula-chat/db';
import { NotFoundError } from '@nebula-chat/errors';
import { auditService } from '@server/modules/audit/audit.service';
import { runRepository } from '@server/modules/run/run.repository';
import type { RunReader, RunWithSteps } from '@server/modules/run/run.types';
import { streamService } from '@server/modules/stream/stream.service';
import { promoteClarifyingQuestionTimeout } from '@server/queue/clarifyingQuestionTimeout';
import type { RequestLogger } from '@server/utils/http/requestLogger';
import { orNotFound } from '@server/utils/orNotFound';

// A waiting Run holds no job, so cancelling it is a flag plus making its question's timeout job fire now; the worker ends it.
const cancelWaitingRun = async (
  { id, questionMessageId }: { id: string; questionMessageId: string | null },
  logger: RequestLogger,
): Promise<void> => {
  await streamService.requestRunCancel(id);
  // No question, no timeout job: the same as the helper finding none.
  if (questionMessageId) await promoteClarifyingQuestionTimeout(questionMessageId, logger);
};

export const runService = {
  findWaiting: (filter: { sessionId?: string; userId?: string }) =>
    runRepository.findWaiting(filter),
  findInFlight: (sessionId: string, userId: string) =>
    runRepository.findInFlight(sessionId, userId),
  countCompletedSteps: (runId: string) => runRepository.countCompletedSteps(runId),
  claimWaitingTx: (tx: DbTransaction, sessionId: string, userId: string) =>
    runRepository.claimWaitingTx(tx, sessionId, userId),
  createTx: (tx: DbTransaction, data: { userId: string; sessionId: string; messageId: string }) =>
    runRepository.createTx(tx, data),

  /** A Run for its owner, or for an acting Admin, whose read of someone else's Run is audited before it is served. */
  async getRun(runId: string, reader: RunReader): Promise<RunWithSteps> {
    const own = await runRepository.findOwnedWithSteps(runId, reader.userId);
    if (own) {
      return own;
    }
    // Not-found rather than forbidden, so a Run id tells a stranger nothing.
    if (!(await reader.isActingAdmin())) {
      throw new NotFoundError('Run', runId);
    }
    const run = orNotFound(await runRepository.findAnyWithSteps(runId), 'Run', runId);
    await auditService.append({
      actorType: 'admin',
      actorUserId: reader.userId,
      action: 'run.read',
      targetType: 'run',
      targetId: runId,
      detail: { userId: run.userId, sessionId: run.sessionId },
    });
    return run;
  },

  /** Cancels the waiting Runs a Session (archiving it must leave it unchanged) or a User (Ban; Pending deletion will) holds. */
  async cancelWaitingRuns(
    filter: { sessionId?: string; userId: string },
    logger: RequestLogger,
  ): Promise<void> {
    const waiting = await runRepository.findWaiting(filter);
    await Promise.all(waiting.map((run) => cancelWaitingRun(run, logger)));
  },

  /** The stop button on a stream that ended on a question: cancels the Run waiting behind it. */
  async cancelWaitingRunOfStream(
    streamId: string,
    userId: string,
    logger: RequestLogger,
  ): Promise<void> {
    const waiting = await runRepository.findWaiting({ userId });
    const behind = await Promise.all(
      waiting.map(async (run) => (await streamService.findLast(run.sessionId)) === streamId),
    );
    await Promise.all(
      waiting.filter((_, i) => behind[i]).map((run) => cancelWaitingRun(run, logger)),
    );
  },
};
