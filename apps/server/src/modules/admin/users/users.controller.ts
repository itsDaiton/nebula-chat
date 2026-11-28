import type { FastifyReply, FastifyRequest } from 'fastify';
import { adminUsersService } from '@server/modules/admin/users/users.service';
import type {
  ListUserSessionsQuery,
  ListUsersQuery,
  UserIdParams,
} from '@server/modules/admin/users/users.types';

export const adminUsersController = {
  async listUsers(req: FastifyRequest<{ Querystring: ListUsersQuery }>, reply: FastifyReply) {
    const page = await adminUsersService.listUsers(req.query);
    return reply.status(200).send(page);
  },
  async getUser(req: FastifyRequest<{ Params: UserIdParams }>, reply: FastifyReply) {
    const user = await adminUsersService.getUser(req.params.id);
    return reply.status(200).send(user);
  },
  async listUserSessions(
    req: FastifyRequest<{ Params: UserIdParams; Querystring: ListUserSessionsQuery }>,
    reply: FastifyReply,
  ) {
    const page = await adminUsersService.listUserSessions(req.params.id, req.query);
    return reply.status(200).send(page);
  },
};
