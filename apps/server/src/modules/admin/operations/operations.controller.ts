import type { FastifyReply, FastifyRequest } from 'fastify';
import { adminOperationsService } from '@server/modules/admin/operations/operations.service';

export const adminOperationsController = {
  async getOperations(_req: FastifyRequest, reply: FastifyReply) {
    const operations = await adminOperationsService.getOperations();
    return reply.status(200).send(operations);
  },
};
