import { BASE_ERROR_CODES } from 'better-auth';
import { APIError, getSessionFromCtx } from 'better-auth/api';
import { deleteSessionCookie } from 'better-auth/cookies';
import type { DbClient } from '@nebula-chat/db';
import { findCredentialAccount } from '../betterAuthInternals';
import type { HookContext } from '../betterAuthInternals';
import type { OnAuthSessionsRevoked } from '../revocation/authSessionsRevoked';
import {
  DELETE_ACCOUNT_REJECTION_MESSAGES,
  findDeleteAccountRejection,
} from './deleteAccountRejection';
import { isSessionFresh, markPendingDeletion } from './pendingDeletion';

type AuthSession = NonNullable<Awaited<ReturnType<typeof getSessionFromCtx>>>;

// better-auth's own confirmation, repeated because the delete hook ends the request in its place.
const assertConfirmed = async (
  { context }: HookContext,
  authSession: AuthSession,
  candidate: string | undefined,
  hash: string | null | undefined,
) => {
  if (candidate) {
    const matches = hash && (await context.password.verify({ hash, password: candidate }));
    if (!matches) throw APIError.from('BAD_REQUEST', BASE_ERROR_CODES.INVALID_PASSWORD);
    return;
  }
  const createdAt = new Date(authSession.session.createdAt);
  if (!isSessionFresh(createdAt, context.sessionConfig.freshAge, new Date())) {
    throw APIError.from('BAD_REQUEST', BASE_ERROR_CODES.SESSION_EXPIRED);
  }
};

/** Confirms an Account deletion, then starts its Pending deletion in place of better-auth's hard delete. */
export const startPendingDeletion = async (
  db: DbClient,
  ctx: HookContext,
  onAuthSessionsRevoked: OnAuthSessionsRevoked,
) => {
  const authSession = await getSessionFromCtx(ctx);
  // No session is better-auth's own 401.
  if (!authSession) return;
  const body = ctx.body as { password?: string; token?: string } | undefined;
  // No verification email is configured, so a token can only be a forgery.
  if (body?.token) {
    throw APIError.from('BAD_REQUEST', BASE_ERROR_CODES.INVALID_TOKEN);
  }
  const { internalAdapter } = ctx.context;
  const credential = await findCredentialAccount(internalAdapter, authSession.user.id);
  const rejection = findDeleteAccountRejection({
    password: body?.password,
    hasPassword: Boolean(credential),
  });
  if (rejection) {
    throw APIError.from('BAD_REQUEST', {
      code: rejection,
      message: DELETE_ACCOUNT_REJECTION_MESSAGES[rejection],
    });
  }
  await assertConfirmed(ctx, authSession, body?.password, credential?.password);
  await markPendingDeletion(db, authSession.user.id, new Date());
  await internalAdapter.deleteUserSessions(authSession.user.id);
  onAuthSessionsRevoked(authSession.user.id);
  deleteSessionCookie(ctx);
  // The shape better-auth answers a delete with, so the client sees no change.
  return ctx.json({ success: true, message: 'User deleted' });
};
