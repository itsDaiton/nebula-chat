import { sessionRepository } from '@server/modules/session/session.repository';
import { BadRequestError, ForbiddenError } from '@nebula-chat/errors';
import { snippetAround } from '@server/modules/session/session.snippet';
import type {
  CreateSessionDTO,
  ListSessionsQuery,
  SessionOwner,
} from '@server/modules/session/session.types';
import { liveService } from '@server/modules/live/live.service';
import { mockSessionService } from '@server/modules/mockSession/mockSession.service';
import { runService } from '@server/modules/run/run.service';
import { streamService } from '@server/modules/stream/stream.service';
import { orNotFound } from '@server/utils/orNotFound';
import type { RequestLogger } from '@server/utils/http/requestLogger';

// Every open tab of the User refetches it, this one included.
const publishChanged = (userId: string, sessionId: string, logger: RequestLogger) =>
  liveService.publish(userId, { type: 'session.changed', sessionId }, logger);

export const sessionService = {
  /** The whole row of a Session its user owns, or null; pass the transaction to read inside one. */
  findOwned: sessionRepository.findOwned,
  setModelTx: sessionRepository.updateModelTx,
  setParametersTx: sessionRepository.updateParametersTx,

  async createSession(data: CreateSessionDTO, user: SessionOwner, logger: RequestLogger) {
    // Runs are Registered-only (GLOSSARY.md); a Guest's Session is always Direct.
    if (data.replyMode === 'run' && user.isAnonymous) {
      throw new ForbiddenError('A Run requires a registered account.');
    }
    const mock = await mockSessionService.resolveForCreate(data.mock, user.isActingAdmin);
    // Runs have no scripts yet (ADR-0046), and a Mock Session never calls a real provider.
    if (mock && data.replyMode === 'run') {
      throw new BadRequestError('A Mock Session cannot use Runs yet.');
    }
    // sessions.userId is NOT NULL (ADR-0010 §2): the owner is the auth
    // session's user, resolved in the route handler — never trusted from the request body.
    const session = await sessionRepository.create({ ...data, mock }, user.id);
    publishChanged(user.id, session.id, logger);
    return session;
  },
  async getSession(sessionId: string, userId: string) {
    const session = orNotFound(
      await sessionRepository.findById({ sessionId }, userId),
      'Session',
      sessionId,
    );
    // The in-flight reply lives in Redis until the worker ends it; Postgres has only finished ones.
    const activeStreamId = await streamService.findActive(sessionId);
    const activeRun = activeStreamId ? await runService.findInFlight(sessionId, userId) : null;
    const [waiting] = await runService.findWaiting({ sessionId, userId });
    // A Run waiting on its question has no job and no live stream: the last stream is where the question was asked.
    const waitingRun = waiting
      ? {
          id: waiting.id,
          streamId: await streamService.findLast(sessionId),
          stepsCompleted: await runService.countCompletedSteps(waiting.id),
        }
      : null;
    return { ...session, activeStreamId, activeRunId: activeRun?.id ?? null, waitingRun };
  },
  listSessions(userId: string, { limit, cursor, archived }: ListSessionsQuery) {
    return sessionRepository.findAll(userId, limit, cursor, archived);
  },
  async searchSessions(userId: string, query: string, archived = false) {
    const rows = await sessionRepository.search(userId, query, archived);
    return rows.map(({ matchedContent, ...session }) => {
      const snippet = matchedContent ? snippetAround(matchedContent, query) : undefined;
      return snippet ? { ...session, snippet } : session;
    });
  },
  async archiveSession(sessionId: string, userId: string, logger: RequestLogger) {
    const session = orNotFound(
      await sessionRepository.archive(sessionId, userId),
      'Session',
      sessionId,
    );
    publishChanged(userId, sessionId, logger);
    // An archived Session stays unchanged, so a Run waiting in it must not resume or time out into it.
    await runService.cancelWaitingRuns({ sessionId, userId }, logger);
    return session;
  },
  async restoreSession(sessionId: string, userId: string, logger: RequestLogger) {
    const session = orNotFound(
      await sessionRepository.restore(sessionId, userId),
      'Session',
      sessionId,
    );
    publishChanged(userId, sessionId, logger);
    return session;
  },
  async renameSession(sessionId: string, userId: string, title: string, logger: RequestLogger) {
    const session = orNotFound(
      await sessionRepository.rename(sessionId, userId, title),
      'Session',
      sessionId,
    );
    publishChanged(userId, sessionId, logger);
    return session;
  },
};
