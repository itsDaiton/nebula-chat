import { ConflictError, NotFoundError, ValidationError } from '@nebula-chat/errors';
import { adminsRepository } from '@server/modules/admin/admins/admins.repository';
import { adminBlock } from '@server/modules/admin/users/users.eligibility';
import { auditService } from '@server/modules/audit/audit.service';

type UserRow = NonNullable<Awaited<ReturnType<typeof adminsRepository.findUserByEmail>>>;

const toAdmin = ({ id, email, name, twoFactorEnabled, createdAt }: UserRow) => ({
  id,
  email,
  name,
  twoFactorEnabled,
  createdAt,
});

const NOT_ELIGIBLE = {
  guest: 'A Guest cannot be an Admin.',
  unverified: 'Only a user with a verified email can be an Admin.',
  banned: 'A banned user cannot be an Admin.',
};

const findUser = async (email: string) => {
  const user = await adminsRepository.findUserByEmail(email);
  if (!user) {
    throw new NotFoundError('User');
  }
  return user;
};

// The Operator's grants and revocations (ADR-0027 §7).
export const adminsService = {
  async grant(email: string) {
    const user = await findUser(email);
    const block = adminBlock(user);
    if (block === 'alreadyAdmin') {
      throw new ConflictError('This user is already an Admin.');
    }
    if (block) {
      throw new ValidationError(NOT_ELIGIBLE[block]);
    }
    await adminsRepository.setRole(user.id, 'admin');
    await auditService.append({
      actorType: 'operator',
      action: 'admin.granted',
      targetType: 'user',
      targetId: user.id,
      detail: { role: { from: user.role, to: 'admin' } },
    });
    return toAdmin(user);
  },
  async revoke(email: string) {
    const user = await findUser(email);
    if (user.role !== 'admin') {
      throw new ConflictError('This user is not an Admin.');
    }
    await adminsRepository.setRole(user.id, 'user');
    await auditService.append({
      actorType: 'operator',
      action: 'user.role_changed',
      targetType: 'user',
      targetId: user.id,
      detail: { role: { from: 'admin', to: 'user' } },
    });
  },
  async list() {
    const admins = await adminsRepository.listAdmins();
    return admins.map(toAdmin);
  },
};
