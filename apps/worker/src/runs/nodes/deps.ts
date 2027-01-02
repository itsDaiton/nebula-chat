import type { HistoryMessage } from '@worker/llm/history';
import type { OrchestratorDeps } from '@worker/runs/orchestrator/deps';
import type { Brief } from '@worker/runs/brief';

export type RunGraphDeps = OrchestratorDeps & {
  saveBrief: (brief: Brief) => Promise<void>;
  /** The triggering user Message, and the Session's earlier Messages oldest first. */
  message: string;
  history: HistoryMessage[];
};
