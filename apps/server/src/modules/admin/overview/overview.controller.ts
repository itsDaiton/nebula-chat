import type { FastifyReply, FastifyRequest } from 'fastify';
import { adminOverviewService } from '@server/modules/admin/overview/overview.service';
import type { OverviewQuery } from '@server/modules/admin/overview/overview.types';

export const adminOverviewController = {
  async getOverview(req: FastifyRequest<{ Querystring: OverviewQuery }>, reply: FastifyReply) {
    const overview = await adminOverviewService.getOverview(req.query.range);
    return reply.status(200).send(overview);
  },
};
