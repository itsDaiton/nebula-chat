import type { FastifyPluginCallbackZodOpenApi } from 'fastify-zod-openapi';
import { errorEnvelopeSchema } from '@nebula-chat/errors';
import { sessionController } from '@server/modules/session/session.controller';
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
import { jsonResponse } from '@server/utils/jsonResponse';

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
        400: jsonResponse('Invalid request body', errorEnvelopeSchema),
        403: jsonResponse('A Guest asked for a Run Session', errorEnvelopeSchema),
        429: jsonResponse('Rate limit exceeded', errorEnvelopeSchema),
      },
    },
    // A Session needs an owner (sessions.userId is NOT NULL), so an auth
    // session is required; the owner id is read from it, never the body.
    config: { access: 'user', rateLimit: { max: 30, timeWindow: '1 minute' } },
    handler: sessionController.create,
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
    // Owner-scoped: results are filtered to the auth session's user (ADR-0010 §2).
    config: { access: 'user' },
    handler: sessionController.search,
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
    // Owner-scoped: another user's session reads as 404, never 403 (no leak).
    config: { access: 'user' },
    handler: sessionController.archive,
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
    // Owner-scoped: another user's session reads as 404, never 403 (no leak).
    config: { access: 'user' },
    handler: sessionController.restore,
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
    // Owner-scoped: another user's session reads as 404, never 403 (no leak).
    config: { access: 'user' },
    handler: sessionController.rename,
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
    // Owner-scoped: another user's session reads as 404, never 403 (no leak).
    config: { access: 'user' },
    handler: sessionController.get,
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
    // Owner-scoped: only the auth session's user's Sessions are listed (ADR-0010 §2).
    config: { access: 'user' },
    handler: sessionController.list,
  });
  done();
};

export default sessionRoutes;
