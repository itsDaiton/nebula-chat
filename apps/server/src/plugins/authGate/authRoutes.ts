import { toNodeHandler } from 'better-auth/node';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { ERROR_STATUS, INTERNAL_ERROR_ENVELOPE, NotFoundError } from '@nebula-chat/errors';
import { auth } from '@server/auth';
import { logRequestFailed } from '@server/errors/error.handler';
import { recordErrorType } from '@server/errors/requestErrorType';
import { forwardReplyHeaders } from '@server/utils/forwardReplyHeaders';

/**
 * Logs and ends a hijacked auth request whose handler threw: the hijack bypasses
 * `errorHandler`, so without this the raw response never ends and the client hangs.
 */
const failAuthRequest = (err: unknown, req: FastifyRequest, reply: FastifyReply): void => {
  const res = reply.raw;
  const status = res.headersSent ? res.statusCode : ERROR_STATUS.Internal;
  // Names the 500's `http.request.completed` line; a destroyed response writes none.
  recordErrorType(req, 'Internal');
  logRequestFailed(err, req, reply, 'Internal', status);

  if (!res.headersSent) {
    // A half-built better-auth response (a session cookie, say) must not ride on the 500;
    // the CORS headers must, or the browser hides the 500 from the client.
    for (const name of res.getHeaderNames()) {
      res.removeHeader(name);
    }
    forwardReplyHeaders(reply);
    res
      .writeHead(ERROR_STATUS.Internal, { 'content-type': 'application/json; charset=utf-8' })
      .end(JSON.stringify(INTERNAL_ERROR_ENVELOPE));
  } else if (!res.writableEnded) {
    // Too late for a status: drop the connection so the client sees the failure.
    res.destroy();
  }
};

const ADMIN_PLUGIN_PREFIX = '/api/auth/admin';

// The path as better-auth's router would match it: its Node adapter parses `base + url`, which resolves `.`, `..` and `%2e`;
// then percent-escapes decoded and case ignored.
const isAdminPluginPath = (url: string): boolean => {
  const { pathname } = new URL(`http://localhost${url}`);
  let path = pathname;
  try {
    path = decodeURIComponent(pathname);
  } catch {
    // An undecodable path can't name the admin plugin's routes.
  }
  const normalized = path.toLowerCase().replace(/\/{2,}/g, '/');
  return normalized === ADMIN_PLUGIN_PREFIX || normalized.startsWith(`${ADMIN_PLUGIN_PREFIX}/`);
};

/**
 * Mounts better-auth at `GET|POST /api/auth/*` on the raw req/res (hidden from OpenAPI).
 * Its passthrough body parser lives in an encapsulated child scope, so the rest of the API keeps JSON parsing.
 */
export const mountAuthRoutes = async (app: FastifyInstance) => {
  const authHandler = toNodeHandler(auth);

  await app.register((authScope, _opts, registered) => {
    // Scoped to this child instance only: better-auth owns the raw body, so the
    // JSON/urlencoded parsers must hand the stream through untouched here.
    authScope.addContentTypeParser(
      ['application/json', 'application/x-www-form-urlencoded'],
      (_req, _payload, done) => done(null, undefined),
    );

    authScope.route({
      method: ['GET', 'POST'],
      url: '/api/auth/*',
      schema: { hide: true },
      // better-auth does its own checks (sign-in has no session yet).
      config: { access: 'public' },
      handler: async (req, reply) => {
        // Answered before the hijack; admin actions must use the audited `/api/admin/*` (ADR-0027 §6).
        if (isAdminPluginPath(req.url)) {
          return reply.status(ERROR_STATUS.NotFound).send(new NotFoundError('Route').toEnvelope());
        }
        reply.hijack();
        forwardReplyHeaders(reply);
        try {
          await authHandler(req.raw, reply.raw);
        } catch (err) {
          failAuthRequest(err, req, reply);
        }
      },
    });
    registered();
  });
};
