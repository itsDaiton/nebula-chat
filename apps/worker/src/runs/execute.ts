import type { BaseCheckpointSaver, StateSnapshot } from '@langchain/langgraph';
import type { RunJob } from '@nebula-chat/contracts';
import { NotFoundError } from '@nebula-chat/errors';
import type { LivePublisher } from '@worker/live/publish';
import { loadConversation } from '@worker/messages/conversation';
import { replySource } from '@worker/mock/reply';
import type { MockReplies } from '@worker/mock/reply';
import type { KeyResolverFactory } from '@worker/ownKeys/resolver';
import { executeReply } from '@worker/replies/execute';
import type { ReplyStreamWriter } from '@worker/replies/stream';
import type { ClarifyingQuestion } from '@worker/runs/question/askUser';
import { modelsAt } from '@worker/runs/models';
import type { RunGraphDeps } from '@worker/runs/nodes/deps';
import { pauseForAnswer } from '@worker/runs/question/pause';
import { resumeInput } from '@worker/runs/question/resume';
import type { ResumeCommand } from '@worker/runs/question/resume';
import { createRunGraph } from '@worker/runs/graph/create';
import type { RunStateValues } from '@worker/runs/graph/state';
import { endStatusOf } from '@worker/runs/status';
import type { RunStore } from '@worker/runs/stores/run/store';
import { settleRun } from '@worker/runs/settle';
import { toReplyStreamEvents } from '@worker/runs/steps/events';
import type { RunStreamChunk } from '@worker/runs/steps/events';
import { createTokenTally } from '@worker/runs/tokenTally';

export type RunDeps = Pick<
  RunGraphDeps,
  'steps' | 'ledger' | 'models' | 'prompts' | 'logger' | 'limits'
> & {
  /** The web tools, calling Tavily or the fake at the given address. */
  toolbox: (mockUrl: string | undefined) => RunGraphDeps['toolbox'];
  keys: KeyResolverFactory;
  runs: RunStore;
  stream: ReplyStreamWriter;
  pubsub: LivePublisher;
  /** Postgres in production, in memory in tests; the Run's id is the thread. */
  checkpointer: BaseCheckpointSaver;
  runTimeoutMs: number;
  mock: MockReplies;
  /** Schedules the delayed job that ends the Run's wait for an answer. */
  scheduleQuestionTimeout: (
    runId: string,
    questionMessageId: string,
    keyRefs: RunJob['keyRefs'],
  ) => Promise<void>;
  /** How often a Run checks for a cancel request. Default 1 s. */
  cancelPollMs?: number;
};

/** Where a Run's thread stands: `new`, with work `pending` (its input answers a question, if it asked one), or `finished`. */
type ThreadState =
  { type: 'new' } | { type: 'pending'; input: ResumeCommand | null } | { type: 'finished' };

// A thread with state is never started again.
const threadStateOf = (
  { createdAt, next, tasks }: StateSnapshot,
  resume: RunJob['resume'],
  recent: Parameters<typeof resumeInput>[1],
): ThreadState => {
  if (createdAt === undefined) return { type: 'new' };
  if (next.length === 0) return { type: 'finished' };
  const asking = tasks.some((task) => task.interrupts.length > 0);
  return { type: 'pending', input: asking && resume ? resumeInput(resume, recent) : null };
};

/** Executes one Run as its graph, streaming Step events and the answer, then ends the stream with the Run's status. */
export const executeRun = async (
  job: RunJob,
  deps: RunDeps,
  { finalAttempt = true }: { finalAttempt?: boolean } = {},
): Promise<void> => {
  const { runs, checkpointer } = deps;
  const { runId, sessionId, userId } = job;
  const jobKeys = deps.keys({ userId, keyRefs: job.keyRefs });
  const thread = { configurable: { thread_id: runId } };
  const tally = createTokenTally();
  const startMs = Date.now();
  // Before the Run was found there is nothing to record.
  let isFound = false;
  // The answer streamed so far: what a stopped Run keeps, with its finished Steps.
  let answer = '';

  await executeReply(
    {
      ...deps,
      reply: job,
      keys: jobKeys,
      label: 'Run',
      event: 'chat.run.completed',
      attributes: () => ({ 'nebula.run.id': runId }),
      detail: () => `${tally.used()} tokens`,
      keepPartial: () =>
        settleRun(deps, job, { status: 'cancelled', tokensUsed: tally.used(), answer }),
      recordFailure: async (error) => {
        const failed = { status: 'failed', tokensUsed: tally.used(), error } as const;
        if (isFound) await settleRun(deps, job, failed);
      },
      canRetry: !finalAttempt,
    },
    async ({ events, signal, checkCancelled, cancellable, complete }) => {
      const found = await runs.findRun(runId, userId);
      if (!found) throw new NotFoundError('Run', runId);
      isFound = true;
      const { mock, keys, baseUrl } = replySource(deps.mock, found, jobKeys);
      const mockUrl = await baseUrl();
      const conversation = await loadConversation(runs, sessionId, job.messageId);
      await runs.markRunning(runId, deps.limits.tokenBudget);
      const graph = createRunGraph({
        ...deps,
        mock,
        keys,
        models: modelsAt(deps.models, mockUrl),
        toolbox: deps.toolbox(mockUrl),
        runId,
        userId,
        sessionId,
        tally,
        // Checked at the start of each Orchestrator turn, so a stop lands between turns even between polls.
        checkCancelled,
        saveBrief: (brief) => runs.saveBrief(runId, brief),
        saveQuestion: (question) =>
          runs.createAssistantMessage({ ...question, sessionId, runId, tokenCount: 0 }),
        message: conversation.userMessage.content,
        history: conversation.history,
      }).compile({ checkpointer });

      const state = threadStateOf(await graph.getState(thread), job.resume, conversation.recent);
      if (state.type !== 'new') tally.seed(await deps.steps.completedTokens(runId));
      if (state.type !== 'finished') {
        await cancellable(async () => {
          const chunks = await graph.stream(state.type === 'new' ? {} : state.input, {
            ...thread,
            streamMode: ['messages', 'custom'],
            subgraphs: true,
            signal,
          });
          for await (const chunk of chunks) {
            for (const event of toReplyStreamEvents(chunk as RunStreamChunk)) {
              if (event.type === 'token') answer += event.token;
              events.push(event);
            }
          }
          await events.flushed();
        }, deps.runTimeoutMs);
      }

      // The interrupt shows once per graph level in the stream; the root's pending task is the one place to read it.
      const final = await graph.getState(thread);
      const [interrupted] = final.tasks.flatMap((task) => task.interrupts);
      const tokensUsed = tally.used();
      if (interrupted) {
        const question = interrupted.value as ClarifyingQuestion;
        return pauseForAnswer(job, question, tokensUsed, deps, startMs);
      }
      const values = final.values as RunStateValues;
      const status = endStatusOf(values, job.resume?.answerMessageId === null);
      await settleRun(deps, job, { status, tokensUsed, answer: values.answer });
      await complete(status, status);
    },
  );
};
