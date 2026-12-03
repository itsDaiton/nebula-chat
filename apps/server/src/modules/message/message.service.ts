import { messageRepository } from '@server/modules/message/message.repository';
import type { DbTransaction } from '@nebula-chat/db';
import type { CreateMessageDTO } from '@server/modules/message/message.types';
import { sessionService } from '@server/modules/session/session.service';
import { NotFoundError } from '@nebula-chat/errors';
import { orNotFound } from '@server/utils/orNotFound';

export const messageService = {
  createTx: (tx: DbTransaction, data: CreateMessageDTO & { runId?: string }) =>
    messageRepository.createTx(tx, data),
  findAll: (userId: string, sessionId?: string) => messageRepository.findAll(userId, sessionId),
  countUserMessagesByOwner: (userId: string) => messageRepository.countUserMessagesByOwner(userId),
  async getMessage(messageId: string, userId: string) {
    return orNotFound(
      await messageRepository.findById({ messageId }, userId),
      'Message',
      messageId,
    );
  },
  async getAllMessages(userId: string, sessionId?: string) {
    // A foreign or missing Session is a 404, as on every other id route, not an empty list.
    if (sessionId !== undefined && !(await sessionService.findOwned(sessionId, userId))) {
      throw new NotFoundError('Session', sessionId);
    }
    return messageRepository.findAll(userId, sessionId);
  },
};
