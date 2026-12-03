import type { FastifyReply, FastifyRequest } from 'fastify';
import { auditService } from '@server/modules/audit/audit.service';
import type { ListAuditQuery } from '@server/modules/audit/audit.types';

export const auditController = {
  async list(req: FastifyRequest<{ Querystring: ListAuditQuery }>, reply: FastifyReply) {
    const page = await auditService.list(req.query);
    return reply.status(200).send(page);
  },
};
