import type { FastifyReply, FastifyRequest } from 'fastify';
import { adminSessionsService } from '@server/modules/admin/sessions/sessions.service';
import type {
  ListSessionsQuery,
  SessionIdParams,
} from '@server/modules/admin/sessions/sessions.types';
import { getSessionData } from '@server/plugins/authGate/sessionData';

export const adminSessionsController = {
  async listSessions(req: FastifyRequest<{ Querystring: ListSessionsQuery }>, reply: FastifyReply) {
    const page = await adminSessionsService.listSessions(req.query);
    return reply.status(200).send(page);
  },
  async readSession(req: FastifyRequest<{ Params: SessionIdParams }>, reply: FastifyReply) {
    const session = await adminSessionsService.readSession(
      req.params.id,
      getSessionData(req).user.id,
    );
    return reply.status(200).send(session);
  },
};
