import type { FastifyReply, FastifyRequest } from 'fastify';
import { adminRunsService } from '@server/modules/admin/runs/runs.service';
import type { ListRunsQuery } from '@server/modules/admin/runs/runs.types';

export const adminRunsController = {
  async listRuns(req: FastifyRequest<{ Querystring: ListRunsQuery }>, reply: FastifyReply) {
    const page = await adminRunsService.listRuns(req.query);
    return reply.status(200).send(page);
  },
};
