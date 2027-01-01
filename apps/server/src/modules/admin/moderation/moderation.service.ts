import {
  ConflictError,
  LastAdminError,
  NotEligibleForAdminError,
  ValidationError,
} from '@nebula-chat/errors';
import { adminApi } from '@server/modules/admin/moderation/moderation.betterAuthAdmin';
import { adminModerationRepository } from '@server/modules/admin/moderation/moderation.repository';
import type { BanUserDTO, SetRoleDTO } from '@server/modules/admin/moderation/moderation.types';
import { adminBlock } from '@server/modules/admin/users/users.eligibility';
import { isBannedNow } from '@server/modules/admin/users/users.status';
import { auditService } from '@server/modules/audit/audit.service';
import { liveService } from '@server/modules/live/live.service';
import { runService } from '@server/modules/run/run.service';
import type { RequestLogger } from '@server/utils/requestLogger';
import { orNotFound } from '@server/utils/orNotFound';

type ModerationTarget = NonNullable<
  Awaited<ReturnType<typeof adminModerationRepository.findModerationTarget>>
>;

const NOT_ELIGIBLE = {
  guest: 'A Guest cannot be an Admin.',
  unverified: 'Only a user with a verified email can be an Admin.',
  banned: 'A banned user cannot be an Admin; unban them first.',
};

const findModerationTarget = async (id: string) =>
  orNotFound(await adminModerationRepository.findModerationTarget(id), 'User', id);

const assertNotLastAdmin = async (user: ModerationTarget) => {
  if (
    user.role === 'admin' &&
    (await adminModerationRepository.countOtherActiveAdmins(user.id)) === 0
  ) {
    throw new LastAdminError();
  }
};

// The Admin's own moderation actions.
export const adminModerationService = {
  // Admins moderating through better-auth's server API, so sessions and caches are handled by the library.
  async setRole(userId: string, { role }: SetRoleDTO, adminId: string, headers: Headers) {
    const user = await findModerationTarget(userId);
    if (role === 'admin') {
      const block = adminBlock(user);
      if (block === 'alreadyAdmin') {
        throw new ConflictError('This user is already an Admin.');
      }
      if (block) {
        throw new NotEligibleForAdminError(NOT_ELIGIBLE[block]);
      }
    } else {
      if (user.role !== 'admin') {
        throw new ConflictError('This user is not an Admin.');
      }
      await assertNotLastAdmin(user);
    }
    await adminApi().setRole({ body: { userId, role }, headers });
    await auditService.append({
      actorType: 'admin',
      actorUserId: adminId,
      action: role === 'admin' ? 'admin.granted' : 'user.role_changed',
      targetType: 'user',
      targetId: userId,
      detail: { role: { from: user.role, to: role } },
    });
  },
  async banUser(
    userId: string,
    { reason, note, expiresAt }: BanUserDTO,
    adminId: string,
    headers: Headers,
    logger: RequestLogger,
  ) {
    if (userId === adminId) {
      throw new ValidationError('You cannot ban yourself.');
    }
    const user = await findModerationTarget(userId);
    if (isBannedNow(user)) {
      throw new ConflictError('This user is already banned.');
    }
    await assertNotLastAdmin(user);
    const banExpiresIn = expiresAt
      ? Math.max(1, Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 1000))
      : undefined;
    // Before the ban, so a failed write leaves a note nobody sees instead of a ban without one.
    await adminModerationRepository.setBanNote(userId, note ?? null);
    await adminApi().banUser({
      body: { userId, ...(reason && { banReason: reason }), ...(banExpiresIn && { banExpiresIn }) },
      headers,
    });
    liveService.revoke(userId, logger);
    await auditService.append({
      actorType: 'admin',
      actorUserId: adminId,
      action: 'user.banned',
      targetType: 'user',
      targetId: userId,
      detail: { reason: reason ?? null, note: note ?? null, expiresAt: expiresAt ?? null },
    });
    // A banned owner cannot answer, so their waiting Runs end instead of timing out into a banned account.
    await runService.cancelWaitingRuns({ userId }, logger);
  },
  async unbanUser(userId: string, adminId: string, headers: Headers) {
    const user = await findModerationTarget(userId);
    if (!isBannedNow(user)) {
      throw new ConflictError('This user is not banned.');
    }
    await adminApi().unbanUser({ body: { userId }, headers });
    await adminModerationRepository.setBanNote(userId, null);
    await auditService.append({
      actorType: 'admin',
      actorUserId: adminId,
      action: 'user.unbanned',
      targetType: 'user',
      targetId: userId,
      detail: { reason: user.banReason },
    });
  },
  // An Admin undoing an Account deletion (ADR-0028 §1); the User signing in restores through better-auth instead.
  async restoreUser(userId: string, adminId: string) {
    const user = orNotFound(
      await adminModerationRepository.findPendingDeletion(userId),
      'User',
      userId,
    );
    if (!user.pendingDeletionAt) {
      throw new ConflictError('This user is not pending deletion.');
    }
    await adminModerationRepository.clearPendingDeletion(userId);
    await auditService.append({
      actorType: 'admin',
      actorUserId: adminId,
      action: 'user.restored',
      targetType: 'user',
      targetId: userId,
      detail: { pendingDeletionAt: user.pendingDeletionAt.toISOString() },
    });
  },
};
