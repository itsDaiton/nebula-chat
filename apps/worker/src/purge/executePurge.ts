import { logEvent } from '@nebula-chat/otel';
import type { Logger } from '@nebula-chat/otel';
import type { PurgeCounts, PurgeCutoffs, PurgeStore } from '@worker/purge/purgeStore';

const DAY_MS = 24 * 60 * 60 * 1000;

export type PurgeDeps = {
  store: PurgeStore;
  logger: Logger;
  now: () => Date;
  pendingDeletionDays: number;
  guestInactiveDays: number;
};

// Rerunning is safe: a Purged User is gone, so an interrupted run's retry finds only what is left.
export const executePurge = async (deps: PurgeDeps): Promise<PurgeCounts> => {
  const now = deps.now().getTime();
  const cutoffs: PurgeCutoffs = {
    pendingDeletionBefore: new Date(now - deps.pendingDeletionDays * DAY_MS),
    guestInactiveBefore: new Date(now - deps.guestInactiveDays * DAY_MS),
  };
  const due = await deps.store.findDue(cutoffs);
  const counts: PurgeCounts = { pendingUsers: 0, guests: 0, failed: 0 };

  const purge = async (ids: string[], purged: 'pendingUsers' | 'guests') => {
    for (const userId of ids) {
      try {
        if (await deps.store.purgeUser(userId, cutoffs)) counts[purged]++;
      } catch (err) {
        counts.failed++;
        logEvent(
          deps.logger,
          'warn',
          'account.purge.user.failed',
          { 'user.id': userId, err },
          'Purge of a User failed; the retry picks it up',
        );
      }
    }
  };
  await purge(due.pendingUserIds, 'pendingUsers');
  await purge(due.guestIds, 'guests');

  if (counts.pendingUsers + counts.guests > 0) await deps.store.appendAudit(counts);
  logEvent(
    deps.logger,
    'info',
    'account.purge.completed',
    {
      'nebula.purge.pending_users': counts.pendingUsers,
      'nebula.purge.guests': counts.guests,
      'nebula.purge.failed': counts.failed,
    },
    'Purge finished',
  );
  return counts;
};
