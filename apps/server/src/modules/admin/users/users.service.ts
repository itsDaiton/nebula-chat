import { NotFoundError } from '@nebula-chat/errors';
import { adminUsersRepository } from '@server/modules/admin/users/users.repository';
import { isBannedNow, statusOf } from '@server/modules/admin/users/users.status';
import type {
  ListUserSessionsQuery,
  ListUsersQuery,
} from '@server/modules/admin/users/users.types';
import { orNotFound } from '@server/utils/orNotFound';

type SummaryRow = Awaited<ReturnType<typeof adminUsersRepository.listUsers>>['users'][number];

const toUserSummary = (user: SummaryRow) => ({
  id: user.id,
  email: user.email,
  name: user.name,
  status: statusOf(user),
  role: user.role === 'admin' ? ('admin' as const) : ('user' as const),
  twoFactorEnabled: user.twoFactorEnabled,
  messagesSent: user.messagesSent,
  sessionsCount: user.sessionsCount,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

export const adminUsersService = {
  async listUsers({ limit, cursor, ...filters }: ListUsersQuery) {
    const page = await adminUsersRepository.listUsers(filters, limit, cursor);
    return { ...page, users: page.users.map(toUserSummary) };
  },
  async getUser(id: string) {
    const user = orNotFound(await adminUsersRepository.findUserDetail(id), 'User', id);
    return {
      ...toUserSummary(user),
      ban: isBannedNow(user)
        ? { reason: user.banReason, note: user.banNote, expiresAt: user.banExpires }
        : null,
      pendingDeletionAt: user.pendingDeletionAt,
    };
  },
  async listUserSessions(userId: string, { limit, cursor }: ListUserSessionsQuery) {
    if (!(await adminUsersRepository.exists(userId))) {
      throw new NotFoundError('User', userId);
    }
    return adminUsersRepository.listUserSessions(userId, limit, cursor);
  },
};
