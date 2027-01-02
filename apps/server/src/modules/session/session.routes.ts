import type { FastifyPluginCallbackZodOpenApi } from 'fastify-zod-openapi';
import { errorEnvelopeSchema } from '@nebula-chat/errors';
import {
  sessionDetailResponseSchema,
  sessionResponseSchema,
  sessionSearchResultsSchema,
  createSessionSchema,
  sessionIdParamsSchema,
  listSessionsQuerySchema,
  renameSessionSchema,
  paginatedSessionsResponseSchema,
  searchSessionsQuerySchema,
} from '@server/modules/session/session.validation';
import { sessionService } from '@server/modules/session/session.service';
import { isActingAdmin } from '@server/plugins/authGate/gates';
import { getSessionData } from '@server/plugins/authGate/sessionData';
import { jsonResponse } from '@server/utils/http/jsonResponse';

const sessionRoutes: FastifyPluginCallbackZodOpenApi = (app, _options, done) => {
  app.post('', {
    schema: {
      description: 'Create a new session with a title',
      summary: 'Create session',
      tags: ['Sessions'],
      operationId: 'createSession',
      body: createSessionSchema,
      response: {
        201: jsonResponse('Session created successfully', sessionResponseSchema),
        400: jsonResponse('Invalid request body, or a Mock Session with Runs', errorEnvelopeSchema),
        403: jsonResponse(
          'A Guest asked for a Run Session, or the caller may not start a Mock Session',
          errorEnvelopeSchema,
        ),
        429: jsonResponse('Rate limit exceeded', errorEnvelopeSchema),
      },
    },
    config: { access: 'user', rateLimit: { max: 30, timeWindow: '1 minute' } },
    handler: async (req, reply) => {
      const { id, isAnonymous } = getSessionData(req).user;
      const owner = { id, isAnonymous, isActingAdmin: () => isActingAdmin(req) };
      return reply.status(201).send(await sessionService.createSession(req.body, owner, req.log));
    },
  });

  app.get('/search', {
    schema: {
      description:
        'Search the caller’s own sessions by title or Message content, ordered by creation date. A match inside a Message adds a `snippet` around it. Archived sessions are excluded unless `archived=true`.',
      summary: 'Search sessions',
      tags: ['Sessions'],
      operationId: 'searchSessions',
      querystring: searchSessionsQuerySchema,
      response: {
        200: jsonResponse('Matching sessions owned by the caller', sessionSearchResultsSchema),
        400: jsonResponse('Invalid search query', errorEnvelopeSchema),
      },
    },
    config: { access: 'user' },
    handler: async (req) =>
      sessionService.searchSessions(getSessionData(req).user.id, req.query.q, req.query.archived),
  });

  app.post('/:sessionId/archive', {
    schema: {
      description:
        'Archive one of the caller’s own sessions: hidden from the session list, kept unchanged. Idempotent.',
      summary: 'Archive session',
      tags: ['Sessions'],
      operationId: 'archiveSession',
      params: sessionIdParamsSchema,
      response: {
        200: jsonResponse('Session archived', sessionResponseSchema),
        400: jsonResponse('Invalid session ID format', errorEnvelopeSchema),
        404: jsonResponse('Session not found or not owned by the caller', errorEnvelopeSchema),
      },
    },
    config: { access: 'user' },
    handler: async (req) =>
      sessionService.archiveSession(req.params.sessionId, getSessionData(req).user.id, req.log),
  });

  app.post('/:sessionId/restore', {
    schema: {
      description: 'Restore one of the caller’s own archived sessions. Idempotent.',
      summary: 'Restore session',
      tags: ['Sessions'],
      operationId: 'restoreSession',
      params: sessionIdParamsSchema,
      response: {
        200: jsonResponse('Session restored', sessionResponseSchema),
        400: jsonResponse('Invalid session ID format', errorEnvelopeSchema),
        404: jsonResponse('Session not found or not owned by the caller', errorEnvelopeSchema),
      },
    },
    config: { access: 'user' },
    handler: async (req) =>
      sessionService.restoreSession(req.params.sessionId, getSessionData(req).user.id, req.log),
  });

  app.patch('/:sessionId', {
    schema: {
      description:
        'Rename one of the caller’s own sessions. The title is trimmed and must not be empty.',
      summary: 'Rename session',
      tags: ['Sessions'],
      operationId: 'renameSession',
      params: sessionIdParamsSchema,
      body: renameSessionSchema,
      response: {
        200: jsonResponse('Session renamed', sessionResponseSchema),
        400: jsonResponse('Invalid session ID or title', errorEnvelopeSchema),
        404: jsonResponse('Session not found or not owned by the caller', errorEnvelopeSchema),
      },
    },
    config: { access: 'user' },
    handler: async (req) =>
      sessionService.renameSession(
        req.params.sessionId,
        getSessionData(req).user.id,
        req.body.title,
        req.log,
      ),
  });

  app.get('/:sessionId', {
    schema: {
      description: 'Retrieve one of the caller’s own sessions by ID',
      summary: 'Get session by ID',
      tags: ['Sessions'],
      operationId: 'getSession',
      params: sessionIdParamsSchema,
      response: {
        200: jsonResponse('Session retrieved successfully', sessionDetailResponseSchema),
        400: jsonResponse('Invalid session ID format', errorEnvelopeSchema),
        404: jsonResponse('Session not found or not owned by the caller', errorEnvelopeSchema),
      },
    },
    config: { access: 'user' },
    handler: async (req) =>
      sessionService.getSession(req.params.sessionId, getSessionData(req).user.id),
  });

  app.get('', {
    schema: {
      description:
        'Retrieve the caller’s own sessions with cursor-based pagination. Returns up to 10 sessions by default; archived sessions are excluded unless `archived=true`.',
      summary: 'List sessions',
      tags: ['Sessions'],
      operationId: 'listSessions',
      querystring: listSessionsQuerySchema,
      response: {
        200: jsonResponse(
          'Paginated list of sessions owned by the caller',
          paginatedSessionsResponseSchema,
        ),
      },
    },
    config: { access: 'user' },
    handler: async (req) => sessionService.listSessions(getSessionData(req).user.id, req.query),
  });
  done();
};

export default sessionRoutes;
