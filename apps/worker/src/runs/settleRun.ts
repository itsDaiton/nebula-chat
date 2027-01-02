import type { BaseCheckpointSaver } from '@langchain/langgraph';
import type { RunEndStatus } from '@nebula-chat/contracts';
import type { ErrorEnvelope } from '@nebula-chat/errors';
import type { ReplyStreamWriter } from '@worker/replies/replyStream';
import type { RunStore } from '@worker/runs/stores/runStore';

type UnfailedStatus = Exclude<RunEndStatus, 'failed'>;

/** A failed Run leaves its error; any other leaves the answer it wrote, or had streamed when it was stopped. */
export type RunSettlement = { tokensUsed: number } & (
  { status: 'failed'; error: ErrorEnvelope } | { status: UnfailedStatus; answer: string }
);

/** Records how the Run ended, drops its checkpoints and tells its stream, in that order. */
export const settleRun = async (
  {
    runs,
    checkpointer,
    stream,
  }: { runs: RunStore; checkpointer: BaseCheckpointSaver; stream: ReplyStreamWriter },
  job: { runId: string; sessionId: string; streamId: string },
  end: RunSettlement,
): Promise<void> => {
  const { status, tokensUsed } = end;
  if (end.status !== 'failed' && end.answer.trim()) {
    await runs.createAssistantMessage({
      id: job.streamId,
      sessionId: job.sessionId,
      runId: job.runId,
      content: end.answer,
      tokenCount: tokensUsed,
    });
  }
  await runs.finishRun(job.runId, { status, tokensUsed });
  // Checkpoints are resume state, not storage: the Steps are the record (ADR-0033 §4).
  await checkpointer.deleteThread(job.runId);
  await stream.append(job.streamId, {
    type: 'run-finished',
    runId: job.runId,
    status,
    ...(end.status === 'failed' && { error: end.error }),
  });
};
