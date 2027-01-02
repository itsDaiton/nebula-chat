import type { AdminUserSummaryStatus } from '@/libs/api/generated/model/adminUserSummaryStatus';
import { BADGE_TONE } from '@/shared/utils/badgeTone';

// Colour marks state only: red for a ban, amber for a deletion that can still be undone.
export const USER_STATUS_BADGE: Partial<Record<AdminUserSummaryStatus, string>> = {
  admin: 'bg-border-strong text-foreground',
  banned: BADGE_TONE.destructive,
  pendingDeletion: BADGE_TONE.warning,
};
