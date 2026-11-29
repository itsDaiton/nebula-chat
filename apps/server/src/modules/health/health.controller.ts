import type { FastifyReply, FastifyRequest } from 'fastify';

export const healthController = {
  async root(_req: FastifyRequest, reply: FastifyReply) {
    return reply.status(200).send({ message: 'Welcome to the Nebula Chat API' });
  },
  async check(_req: FastifyRequest, reply: FastifyReply) {
    return reply.status(200).send({ status: 'ok' as const, timestamp: new Date().toISOString() });
  },
};
