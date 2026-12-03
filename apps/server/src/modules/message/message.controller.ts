import type { FastifyReply, FastifyRequest } from 'fastify';
import { messageService } from '@server/modules/message/message.service';
import type { MessageIdParams, ListMessagesQuery } from '@server/modules/message/message.types';
import { getSessionData } from '@server/plugins/authGate/sessionData';

export const messageController = {
  async get(req: FastifyRequest<{ Params: MessageIdParams }>, reply: FastifyReply) {
    const { messageId } = req.params;
    const { user } = getSessionData(req);
    const message = await messageService.getMessage(messageId, user.id);
    return reply.status(200).send(message);
  },
  async list(req: FastifyRequest<{ Querystring: ListMessagesQuery }>, reply: FastifyReply) {
    const { sessionId } = req.query;
    const { user } = getSessionData(req);
    const messages = await messageService.listMessages(user.id, sessionId);
    return reply.status(200).send(messages);
  },
};
