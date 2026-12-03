import { adminSessionsRepository } from '@server/modules/admin/sessions/sessions.repository';
import type { ListSessionsQuery } from '@server/modules/admin/sessions/sessions.types';
import { auditService } from '@server/modules/audit/audit.service';
import { messageService } from '@server/modules/message/message.service';
import { orNotFound } from '@server/utils/orNotFound';

export const adminSessionsService = {
  listSessions({ limit, cursor, ...filters }: ListSessionsQuery) {
    return adminSessionsRepository.listSessions(filters, limit, cursor);
  },
  // Opening a Session is a content read: audited once, after it succeeds, and a failed Audit write fails the read.
  async readSession(sessionId: string, adminId: string) {
    const session = orNotFound(
      await adminSessionsRepository.findSession(sessionId),
      'Session',
      sessionId,
    );
    const messages = await messageService.findSessionMessages(session.userId, sessionId);
    await auditService.append({
      actorType: 'admin',
      actorUserId: adminId,
      action: 'session.read',
      targetType: 'session',
      targetId: sessionId,
      detail: { userId: session.userId },
    });
    return { ...session, messages };
  },
};
