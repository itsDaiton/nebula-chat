/** A User is due when their Pending deletion started, or a Guest was last active, before these. */
export type PurgeCutoffs = { pendingDeletionBefore: Date; guestInactiveBefore: Date };

type PurgeCandidates = { pendingUserIds: string[]; guestIds: string[] };

/** What a run erased and what it could not; counts only, never ids or content (ADR-0028). */
export type PurgeCounts = { pendingUsers: number; guests: number; failed: number };

export type PurgeStore = {
  findDue: (cutoffs: PurgeCutoffs) => Promise<PurgeCandidates>;
  // One transaction per User; false when the User is no longer due (restored, active again, already gone).
  purgeUser: (userId: string, cutoffs: PurgeCutoffs) => Promise<boolean>;
  appendAudit: (counts: PurgeCounts) => Promise<void>;
};
