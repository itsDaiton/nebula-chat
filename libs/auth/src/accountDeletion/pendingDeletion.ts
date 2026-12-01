import { eq } from 'drizzle-orm';
import { AUTH_ERROR_CODES, PENDING_DELETION_DAYS } from '@nebula-chat/contracts';
import { ownKeys, users } from '@nebula-chat/db';
import type { DbClient } from '@nebula-chat/db';

const DAY_MS = 24 * 60 * 60 * 1000;

/** How long a restore token stays valid after a sign-in that found a Pending deletion. */
export const RESTORE_TOKEN_TTL_SECONDS = 10 * 60;

/** Sign-in refused because the User is in Pending deletion; the body carries the Purge date and restore token. */
export const PENDING_DELETION_CODE = AUTH_ERROR_CODES.accountPendingDeletion;

/** Sign-up refused because the email belongs to a User in Pending deletion. */
export const PENDING_DELETION_SIGN_UP_CODE = AUTH_ERROR_CODES.emailPendingDeletion;

export const PENDING_DELETION_MESSAGES = {
  [PENDING_DELETION_CODE]: 'This account is scheduled for deletion. Restore it to keep your data.',
  [PENDING_DELETION_SIGN_UP_CODE]:
    'An account with this email is scheduled for deletion. Sign in to restore it.',
} as const;

export const restoreTokenIdentifier = (token: string) => `restore-account:${token}`;

export const purgeDateOf = (pendingDeletionAt: Date): Date =>
  new Date(pendingDeletionAt.getTime() + PENDING_DELETION_DAYS * DAY_MS);

/** Whether a session created at `createdAt` still counts as a recent sign-in; a `freshAge` of 0 disables the check. */
export const isSessionFresh = (createdAt: Date, freshAgeSeconds: number, now: Date): boolean =>
  freshAgeSeconds === 0 || now.getTime() - createdAt.getTime() < freshAgeSeconds * 1000;

// Own keys go in the same transaction, so a restore never brings them back (ADR-0037).
export const markPendingDeletion = async (db: DbClient, userId: string, now: Date) => {
  await db.transaction(async (tx) => {
    await tx.delete(ownKeys).where(eq(ownKeys.userId, userId));
    await tx.update(users).set({ pendingDeletionAt: now }).where(eq(users.id, userId));
  });
};

export const clearPendingDeletion = async (db: DbClient, userId: string) => {
  await db.update(users).set({ pendingDeletionAt: null }).where(eq(users.id, userId));
};

type PendingRow = { pendingDeletionAt: Date | null; twoFactorEnabled: boolean } | undefined;

const toPendingUser = (row: PendingRow) =>
  row?.pendingDeletionAt
    ? { pendingDeletionAt: row.pendingDeletionAt, twoFactorEnabled: row.twoFactorEnabled }
    : null;

const pendingColumns = {
  pendingDeletionAt: users.pendingDeletionAt,
  twoFactorEnabled: users.twoFactorEnabled,
};

export const findPendingUser = async (db: DbClient, userId: string) => {
  const [row] = await db.select(pendingColumns).from(users).where(eq(users.id, userId));
  return toPendingUser(row);
};

export const findPendingUserByEmail = async (db: DbClient, email: string) => {
  const [row] = await db
    .select(pendingColumns)
    .from(users)
    .where(eq(users.email, email.toLowerCase()));
  return toPendingUser(row);
};
