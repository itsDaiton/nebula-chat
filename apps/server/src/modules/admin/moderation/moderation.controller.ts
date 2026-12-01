import { fromNodeHeaders } from 'better-auth/node';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { adminModerationService } from '@server/modules/admin/moderation/moderation.service';
import type { BanUserDTO, SetRoleDTO } from '@server/modules/admin/moderation/moderation.types';
import type { UserIdParams } from '@server/modules/admin/users/users.types';
import { getSessionData } from '@server/plugins/authGate/sessionData';

export const adminModerationController = {
  async setRole(
    req: FastifyRequest<{ Params: UserIdParams; Body: SetRoleDTO }>,
    reply: FastifyReply,
  ) {
    const { id } = getSessionData(req).user;
    await adminModerationService.setRole(req.params.id, req.body, id, fromNodeHeaders(req.headers));
    return reply.status(204).send();
  },
  async banUser(
    req: FastifyRequest<{ Params: UserIdParams; Body: BanUserDTO }>,
    reply: FastifyReply,
  ) {
    const { id } = getSessionData(req).user;
    await adminModerationService.banUser(
      req.params.id,
      req.body,
      id,
      fromNodeHeaders(req.headers),
      req.log,
    );
    return reply.status(204).send();
  },
  async unbanUser(req: FastifyRequest<{ Params: UserIdParams }>, reply: FastifyReply) {
    const { id } = getSessionData(req).user;
    await adminModerationService.unbanUser(req.params.id, id, fromNodeHeaders(req.headers));
    return reply.status(204).send();
  },
  async restoreUser(req: FastifyRequest<{ Params: UserIdParams }>, reply: FastifyReply) {
    await adminModerationService.restoreUser(req.params.id, getSessionData(req).user.id);
    return reply.status(204).send();
  },
};
