import { and, eq, gt, isNotNull, isNull, ne, or, sql } from 'drizzle-orm';
import { users } from '@nebula-chat/db';
import type { UserStatus } from '@server/modules/admin/users/users.types';

type BanState = { banned: boolean; banExpires: Date | null };

type StatusRow = BanState & {
  isAnonymous: boolean | null;
  pendingDeletionAt: Date | null;
  role: string;
  emailVerified: boolean;
};

export const isBannedNow = ({ banned, banExpires }: BanState) =>
  banned && (!banExpires || banExpires > new Date());

// The first that applies; `statusFilters` below follows the same order.
export const statusOf = (user: StatusRow): UserStatus => {
  if (user.isAnonymous) {
    return 'guest';
  }
  if (user.pendingDeletionAt) {
    return 'pendingDeletion';
  }
  if (isBannedNow(user)) {
    return 'banned';
  }
  if (user.role === 'admin') {
    return 'admin';
  }
  return user.emailVerified ? 'registered' : 'unverified';
};

export const isGuestSql = sql`coalesce(${users.isAnonymous}, false)`;

export const isBannedSql = () =>
  and(eq(users.banned, true), or(isNull(users.banExpires), gt(users.banExpires, new Date())));

export const notBannedSql = () => sql`not coalesce(${isBannedSql()}, false)`;

const notPending = isNull(users.pendingDeletionAt);

// Mirrors the precedence of `statusOf`, so each User is in exactly one status.
export const statusFilters = {
  guest: () => isGuestSql,
  pendingDeletion: () => and(sql`not ${isGuestSql}`, isNotNull(users.pendingDeletionAt)),
  banned: () => and(sql`not ${isGuestSql}`, notPending, isBannedSql()),
  admin: () => and(sql`not ${isGuestSql}`, notPending, notBannedSql(), eq(users.role, 'admin')),
  unverified: () =>
    and(sql`not ${isGuestSql}`, notPending, notBannedSql(), eq(users.emailVerified, false)),
  registered: () =>
    and(
      sql`not ${isGuestSql}`,
      notPending,
      notBannedSql(),
      eq(users.emailVerified, true),
      ne(users.role, 'admin'),
    ),
} satisfies Record<UserStatus, unknown>;
