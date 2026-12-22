import { randomBytes } from 'node:crypto';
import type { DbClient } from '@nebula-chat/db';
import { AUTH_PATHS } from '../betterAuthInternals';
import { cliSessionLifetime } from '../cliLogin';
import {
  RESTORE_TOKEN_TTL_SECONDS,
  findPendingUser,
  purgeDateOf,
  restoreTokenIdentifier,
} from './pendingDeletion';
import { pendingDeletionError } from './pendingDeletionError';

type SessionCreateContext = {
  path: string;
  redirect: (url: string) => unknown;
  context: {
    internalAdapter: {
      createVerificationValue: (value: {
        identifier: string;
        value: string;
        expiresAt: Date;
      }) => Promise<unknown>;
    };
  };
} | null;

const isSocial = (path: string) => path.startsWith('/callback/');
const provesUser = (path: string) => path.startsWith('/two-factor/') || isSocial(path);

/**
 * `databaseHooks.session.create.before`: every sign-in method ends in a session, so this one hook keeps a User in
 * Pending deletion signed out with the Purge date and a restore token, and shortens the CLI's session.
 */
export const createPendingDeletionSessionHook =
  (db: DbClient, errorURL: string | undefined) =>
  async ({ userId }: { userId: string }, ctx: SessionCreateContext | undefined) => {
    const pending = await findPendingUser(db, userId);
    if (!pending) return cliSessionLifetime(ctx?.path, new Date());
    if (!ctx) return false;
    const purgeDate = purgeDateOf(pending.pendingDeletionAt).toISOString();
    // With 2FA, only a session made after a verified code (or a social sign-in, which never has one) may restore.
    // A password sign-in's session is let through: the two-factor plugin swaps it for the code challenge.
    if (pending.twoFactorEnabled) {
      if (ctx.path === AUTH_PATHS.signInEmail) return;
      if (!provesUser(ctx.path)) throw pendingDeletionError(purgeDate);
    }
    const restoreToken = randomBytes(32).toString('hex');
    await ctx.context.internalAdapter.createVerificationValue({
      identifier: restoreTokenIdentifier(restoreToken),
      value: userId,
      expiresAt: new Date(Date.now() + RESTORE_TOKEN_TTL_SECONDS * 1000),
    });
    // A social sign-in or an email link arrives by redirect, so its outcome has to land on a client route.
    if (errorURL && (isSocial(ctx.path) || ctx.path === '/verify-email')) {
      const target = new URL(errorURL);
      target.searchParams.set('pending', purgeDate);
      target.searchParams.set('restoreToken', restoreToken);
      throw ctx.redirect(target.href);
    }
    throw pendingDeletionError(purgeDate, restoreToken);
  };
