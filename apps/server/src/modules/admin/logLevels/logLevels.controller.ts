import type { FastifyReply, FastifyRequest } from 'fastify';
import { adminLogLevelsService } from '@server/modules/admin/logLevels/logLevels.service';
import type { AdminChangeLogLevelDTO } from '@server/modules/admin/logLevels/logLevels.types';
import { getSessionData } from '@server/plugins/authGate/sessionData';

export const adminLogLevelsController = {
  async changeLogLevel(req: FastifyRequest<{ Body: AdminChangeLogLevelDTO }>, reply: FastifyReply) {
    const { id, name } = getSessionData(req).user;
    const result = await adminLogLevelsService.changeLogLevel(req.body, { id, name });
    return reply.status(202).send(result);
  },
};
