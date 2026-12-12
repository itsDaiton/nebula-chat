export type WaitingRun = { userId: string; sessionId: string; messageId: string };

/** Where a waiting Run is settled out of `waiting`: Postgres in production. */
export type WaitingRunStore = {
  /** Moves a `waiting` Run to `next` in one conditional update; null when an answer or a cancel got there first, or the Run waits on another question. */
  settleWaiting: (
    runId: string,
    next: 'queued' | 'cancelled',
    questionMessageId?: string,
  ) => Promise<WaitingRun | null>;
};
