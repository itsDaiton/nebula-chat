import { messageRepository } from '@server/modules/message/message.repository';
import type { DbTransaction } from '@nebula-chat/db';
import type { CreateMessageDTO } from '@server/modules/message/message.types';
import { sessionService } from '@server/modules/session/session.service';
import { NotFoundError } from '@nebula-chat/errors';
import { orNotFound } from '@server/utils/orNotFound';

export const messageService = {
  createTx: (tx: DbTransaction, data: CreateMessageDTO & { runId?: string }) =>
    messageRepository.createTx(tx, data),
  /** The Session's latest prompt with its reply deleted, to be answered again; null when `messageId` and `content` are not that prompt's. */
  async reopenPromptTx(
    tx: DbTransaction,
    sessionId: string,
    { messageId, content }: { messageId: string; content: string },
  ) {
    const prompt = await messageRepository.findLatestPromptTx(tx, sessionId);
    if (prompt?.id !== messageId || prompt.content !== content) return null;
    await messageRepository.countRegenerationTx(tx, prompt.id);
    await messageRepository.deleteRepliesSinceTx(tx, sessionId, prompt.createdAt);
    return { id: prompt.id };
  },
  /** A Session's Messages, oldest first, for a caller that has already checked the Session. */
  findSessionMessages: (userId: string, sessionId: string) =>
    messageRepository.findAll(userId, 'asc', sessionId),
  countPromptsByOwner: (userId: string) => messageRepository.countPromptsByOwner(userId),
  async getMessage(messageId: string, userId: string) {
    return orNotFound(
      await messageRepository.findById({ messageId }, userId),
      'Message',
      messageId,
    );
  },
  async listMessages(userId: string, sessionId?: string) {
    // A foreign or missing Session is a 404, as on every other id route, not an empty list.
    if (sessionId !== undefined && !(await sessionService.findOwned(sessionId, userId))) {
      throw new NotFoundError('Session', sessionId);
    }
    // One Session reads oldest first; the whole history, newest first.
    return sessionId === undefined
      ? messageRepository.findAll(userId, 'desc')
      : messageRepository.findAll(userId, 'asc', sessionId);
  },
};
