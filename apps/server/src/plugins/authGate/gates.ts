import { fromNodeHeaders } from 'better-auth/node';
import type { FastifyReply, FastifyRequest, onRequestAsyncHookHandler } from 'fastify';
import { findAdminRefusal } from '@nebula-chat/auth';
import type { SessionData } from '@nebula-chat/auth';
import { AUTH_ERROR_CODES } from '@nebula-chat/contracts';
import { ForbiddenError, TwoFactorRequiredError, UnauthorizedError } from '@nebula-chat/errors';
import { bindAttributes } from '@nebula-chat/otel';
import { auth } from '@server/auth';
import { attachSessionData } from '@server/plugins/authGate/sessionData';

/**
 * Resolves the session from the cookies (else `UnauthorizedError`), attaches it, and binds the User onto both `req.log` and `reply.log`.
 * Shared by the gates, since a hook cannot call another.
 */
const resolveSession = async (
  req: FastifyRequest,
  reply: FastifyReply,
  { fresh = false } = {},
): Promise<SessionData> => {
  const headers = fromNodeHeaders(req.headers);
  const sessionData = await auth.api.getSession(
    fresh ? { headers, query: { disableCookieCache: true } } : { headers },
  );
  if (!sessionData) {
    throw new UnauthorizedError();
  }
  const typed = sessionData as unknown as SessionData;
  attachSessionData(req, typed);
  const log = bindAttributes(req.log, {
    'user.id': typed.user.id,
    'nebula.user.kind': typed.user.isAnonymous ? 'guest' : 'registered',
  });
  req.log = log;
  reply.log = log;
  return typed;
};

/**
 * onRequest: requires any authenticated session (Guest or Registered) and attaches it for `getSessionData`.
 */
export const requireAuthentication: onRequestAsyncHookHandler = async (req, reply) => {
  await resolveSession(req, reply);
};

/**
 * onRequest: `requireAuthentication` plus a `ForbiddenError` when the session user
 * is a Guest (`isAnonymous`). Use on routes that a Guest must never reach.
 */
export const requireRegistered: onRequestAsyncHookHandler = async (req, reply) => {
  const { user } = await resolveSession(req, reply);
  if (user.isAnonymous) {
    throw new ForbiddenError('This action requires a registered account.');
  }
};

/**
 * onRequest: `requireRegistered` plus a `ForbiddenError` while the email is unverified. An unverified User is
 * Metered, and an Own key would skip the allowance that pushes them to verify.
 */
export const requireVerified: onRequestAsyncHookHandler = async (req, reply) => {
  const { user } = await resolveSession(req, reply);
  if (user.isAnonymous) {
    throw new ForbiddenError('This action requires a registered account.');
  }
  if (!user.emailVerified) {
    throw new ForbiddenError('Verify your email to use your own API key.');
  }
};

// Why the caller is not an acting Admin; null when they are one.
// 'not-found' hides the route from everyone but an admin-role user.
const adminRefusal = (data: SessionData): 'not-found' | TwoFactorRequiredError | null => {
  const refusal = findAdminRefusal(data);
  if (refusal === AUTH_ERROR_CODES.adminRequired) return 'not-found';
  return refusal ? new TwoFactorRequiredError() : null;
};

/**
 * onRequest for `/api/admin/*`: a verified, unbanned Admin whose auth session passed a second factor (ADR-0027 §2).
 * better-auth 1.7 marks no auth session, so `@nebula-chat/auth` sets `twoFactorVerified` on each verified code; a trusted-device or social sign-in never does.
 */
export const requireAdmin: onRequestAsyncHookHandler = async (req, reply) => {
  // Past the cookie cache, so a revoked role, a ban or a fresh verification applies at once.
  const refusal = adminRefusal(await resolveSession(req, reply, { fresh: true }));
  if (refusal === 'not-found') {
    // Fastify's own handler, so the body matches an unknown route's.
    reply.callNotFound();
    return reply;
  }
  if (refusal) {
    throw refusal;
  }
};

/**
 * Whether the caller would pass `requireAdmin`, read past the cookie cache: for a route an Admin may use more widely than a User.
 */
export const isActingAdmin = async (req: FastifyRequest): Promise<boolean> => {
  const sessionData = await auth.api.getSession({
    headers: fromNodeHeaders(req.headers),
    query: { disableCookieCache: true },
  });
  return sessionData !== null && adminRefusal(sessionData as unknown as SessionData) === null;
};
