import { and, eq, ne } from 'drizzle-orm';
import { users } from '@nebula-chat/db';
import { db } from '@server/db';
import { notBannedSql } from '@server/modules/admin/users/users.status';

export const adminModerationRepository = {
  async setBanNote(id: string, banNote: string | null) {
    await db.update(users).set({ banNote }).where(eq(users.id, id));
  },
  async findModerationTarget(id: string) {
    const [row] = await db
      .select({
        id: users.id,
        emailVerified: users.emailVerified,
        isAnonymous: users.isAnonymous,
        banned: users.banned,
        banExpires: users.banExpires,
        banReason: users.banReason,
        role: users.role,
      })
      .from(users)
      .where(eq(users.id, id));
    return row ?? null;
  },
  async countOtherActiveAdmins(id: string) {
    return db.$count(users, and(eq(users.role, 'admin'), ne(users.id, id), notBannedSql()));
  },
  async findPendingDeletion(id: string) {
    const [row] = await db
      .select({ id: users.id, pendingDeletionAt: users.pendingDeletionAt })
      .from(users)
      .where(eq(users.id, id));
    return row ?? null;
  },
  async clearPendingDeletion(id: string) {
    await db.update(users).set({ pendingDeletionAt: null }).where(eq(users.id, id));
  },
};
