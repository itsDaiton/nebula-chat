import type { AdminUserSummaryStatus } from '@/libs/api/generated/model/adminUserSummaryStatus';
import { BADGE_TONE } from '@/shared/utils/badgeTone';

// Colour marks state only: red for a ban, amber for a deletion that can still be undone.
export const USER_STATUS_BADGE: Record<AdminUserSummaryStatus, string> = {
  registered: '',
  unverified: 'border-dashed',
  admin: 'bg-hover text-foreground',
  banned: BADGE_TONE.destructive,
  pendingDeletion: BADGE_TONE.warning,
  guest: 'border-dashed',
};
