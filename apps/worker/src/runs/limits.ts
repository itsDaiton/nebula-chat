/** The limits on one Run's Orchestrator loop; env config in production. */
export type RunLimits = {
  turnCap: number;
  parallelDelegates: number;
  tokenBudget: number;
  handoffThreshold: number;
  delegateTimeoutMs: number;
  delegateToolCallCap: number;
};

/** The Run has spent enough that the Orchestrator should hand off rather than start more work. */
export const nearBudget = (limits: RunLimits, tokensUsed: number): boolean =>
  tokensUsed >= limits.tokenBudget * limits.handoffThreshold;
