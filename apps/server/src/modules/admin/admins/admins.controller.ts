import type { FastifyReply, FastifyRequest } from 'fastify';
import { adminsService } from '@server/modules/admin/admins/admins.service';
import type { AdminEmailParams, GrantAdminDTO } from '@server/modules/admin/admins/admins.types';

export const adminsController = {
  async grant(req: FastifyRequest<{ Body: GrantAdminDTO }>, reply: FastifyReply) {
    const admin = await adminsService.grant(req.body.email);
    return reply.status(201).send(admin);
  },
  async revoke(req: FastifyRequest<{ Params: AdminEmailParams }>, reply: FastifyReply) {
    await adminsService.revoke(req.params.email);
    return reply.status(204).send();
  },
  async list(_req: FastifyRequest, reply: FastifyReply) {
    const admins = await adminsService.list();
    return reply.status(200).send(admins);
  },
};
