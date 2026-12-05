import type { BaseCheckpointSaver } from '@langchain/langgraph';
import type { RunEndStatus } from '@nebula-chat/contracts';
import type { ErrorEnvelope } from '@nebula-chat/errors';
import type { ReplyStreamWriter } from '@worker/replies/replyStream';
import type { RunStore } from '@worker/runs/runStore';

export type RunSettlement = {
  status: RunEndStatus | 'failed' | 'cancelled';
  tokensUsed: number;
  /** The assistant Message the Run leaves: its answer, or what a stopped Run had streamed. */
  answer?: { content: string };
  /** A failed Run's explanation, on its `run-finished` event. */
  error?: ErrorEnvelope;
};

/** Records how the Run ended, drops its checkpoints and tells its stream, in that order. */
export const settleRun = async (
  {
    runs,
    checkpointer,
    stream,
  }: { runs: RunStore; checkpointer: BaseCheckpointSaver; stream: ReplyStreamWriter },
  job: { runId: string; sessionId: string; streamId: string },
  { status, tokensUsed, answer, error }: RunSettlement,
): Promise<void> => {
  if (answer) {
    await runs.createAssistantMessage({
      id: job.streamId,
      sessionId: job.sessionId,
      runId: job.runId,
      content: answer.content,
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
    ...(error ? { error } : {}),
  });
};
