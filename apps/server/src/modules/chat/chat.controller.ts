import type { FastifyReply, FastifyRequest } from 'fastify';
import { messageAllowanceService } from '@server/modules/chat/chat.messageAllowance.service';
import { spendAllowanceService } from '@server/modules/chat/chat.spendAllowance.service';
import type { SendMessageRoute } from '@server/modules/chat/chat.types';
import { chatService } from '@server/modules/chat/chat.service';
import { getSessionData } from '@server/plugins/authGate/sessionData';

export const chatController = {
  async sendMessage(req: FastifyRequest<SendMessageRoute>, reply: FastifyReply) {
    const { user } = getSessionData(req);
    const sent = await chatService.sendMessage(req.params.sessionId, req.body, user, req.log);
    return reply.status(202).send(sent);
  },

  async getMessageAllowance(req: FastifyRequest, reply: FastifyReply) {
    const { user } = getSessionData(req);
    const allowance = await messageAllowanceService.get(user);
    return reply.status(200).send(allowance);
  },

  async getSpendAllowance(req: FastifyRequest, reply: FastifyReply) {
    const { user } = getSessionData(req);
    return reply.status(200).send(await spendAllowanceService.get(user));
  },
};
