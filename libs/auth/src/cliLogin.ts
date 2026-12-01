import type { BetterAuthPlugin } from 'better-auth';
import { APIError, createAuthMiddleware, getSessionFromCtx } from 'better-auth/api';
import { bearer } from 'better-auth/plugins';
import { ADMIN_ROLE, AUTH_ERROR_CODES } from '@nebula-chat/contracts';

/** How long an approved CLI login lasts, however it is used: a 2FA-blessed Admin token must not outlive a work day. */
const CLI_SESSION_TTL_MS = 12 * 60 * 60 * 1000;

// Where a browser reviews a device code: reading it claims it, so all three are held to the same bar.
const REVIEW_PATHS = new Set(['/device', '/device/approve', '/device/deny']);

const CLI_LOGIN_REFUSAL_MESSAGES = {
  [AUTH_ERROR_CODES.adminRequired]: 'Only an Admin can approve a CLI sign-in.',
  [AUTH_ERROR_CODES.twoFactorRequired]:
    'Sign in with two-factor authentication on this device to approve a CLI sign-in.',
} as const;

export type CliLoginRefusal = keyof typeof CLI_LOGIN_REFUSAL_MESSAGES;

/** The plugin fields of an auth session's user and session that decide who may approve. */
export type CliLoginReviewer = {
  user: {
    isAnonymous?: boolean | null;
    emailVerified?: boolean | null;
    banned?: boolean | null;
    role?: string | null;
    twoFactorEnabled?: boolean | null;
  };
  session: { twoFactorVerified?: boolean | null };
};

/** Why this auth session may not review a device code: the admin gate's own conditions (ADR-0027 §2). */
export const findCliLoginRefusal = ({
  user,
  session,
}: CliLoginReviewer): CliLoginRefusal | null => {
  if (user.isAnonymous || !user.emailVerified || user.banned || user.role !== ADMIN_ROLE) {
    return AUTH_ERROR_CODES.adminRequired;
  }
  if (!user.twoFactorEnabled || !session.twoFactorVerified)
    return AUTH_ERROR_CODES.twoFactorRequired;
  return null;
};

type HookContext = Parameters<Parameters<typeof createAuthMiddleware>[0]>[0];

const requireActingAdmin = async (ctx: HookContext) => {
  // Past the cookie cache, so a revoked role or a ban applies at once.
  const authSession = await getSessionFromCtx(ctx, { disableCookieCache: true });
  // Refused here, not left to the plugin: its own read trusts the cookie cache, which outlives a revoked auth session.
  if (!authSession) {
    throw APIError.from('UNAUTHORIZED', {
      code: 'AUTHENTICATION_REQUIRED',
      message: 'Sign in to review a CLI sign-in.',
    });
  }
  // better-auth types the session without plugin fields.
  const refusal = findCliLoginRefusal(authSession as CliLoginReviewer);
  if (refusal) {
    throw APIError.from('FORBIDDEN', {
      code: refusal,
      message: CLI_LOGIN_REFUSAL_MESSAGES[refusal],
    });
  }
};

/** The slice of better-auth's after-hook context the marker reads. */
export type DeviceTokenHookContext = {
  context: {
    returned?: unknown;
    internalAdapter: {
      updateSession: (token: string, session: { twoFactorVerified: boolean }) => Promise<unknown>;
    };
  };
};

/**
 * The CLI's auth session inherits the second factor of the one that approved it: only a
 * 2FA-verified Admin can approve, and without the mark the admin gate would refuse the CLI.
 */
export const markDeviceSessionTwoFactorVerified = async ({
  context,
}: DeviceTokenHookContext): Promise<void> => {
  // A pending, denied or expired poll returns an APIError, which carries no token.
  const token = (context.returned as { access_token?: unknown } | null | undefined)?.access_token;
  if (typeof token !== 'string') return;
  await context.internalAdapter.updateSession(token, { twoFactorVerified: true });
};

/** The slice of better-auth's after-hook context the expiry reads. */
export type DeviceVerifyHookContext = {
  query?: unknown;
  json: (body: Record<string, unknown>) => unknown;
  context: {
    returned?: unknown;
    adapter: {
      findOne: <T>(query: {
        model: string;
        where: { field: string; value: string }[];
      }) => Promise<T | null>;
    };
  };
};

/** Adds `expires_at` to what the reviewing Admin reads, so the page can count the code down. */
export const addDeviceCodeExpiry = async ({ query, json, context }: DeviceVerifyHookContext) => {
  const returned = context.returned as { client_id?: unknown } | null | undefined;
  // Only the claiming reviewer is told the client; nobody else learns the expiry either.
  if (typeof returned?.client_id !== 'string') return;
  const typed = (query as { user_code?: unknown } | undefined)?.user_code;
  if (typeof typed !== 'string') return;
  const find = (value: string) =>
    context.adapter.findOne<{ expiresAt: Date }>({
      model: 'deviceCode',
      where: [{ field: 'userCode', value }],
    });
  // The plugin also matches a code typed with a dash or in lower case.
  const record =
    (await find(typed)) ?? (await find(typed.replace(/[^a-z0-9]/gi, '').toUpperCase()));
  if (!record) return;
  return json({ ...returned, expires_at: new Date(record.expiresAt).toISOString() });
};

/** The `session.create.before` result for the auth session a device code is traded for; any other sign-in keeps the default lifetime. */
export const cliSessionLifetime = (path: string | undefined, now: Date) =>
  path === '/device/token'
    ? { data: { expiresAt: new Date(now.getTime() + CLI_SESSION_TTL_MS) } }
    : undefined;

// Listed after `deviceAuthorization()`, so its after hooks see what the plugin answered.
export const cliLoginPlugin = (): BetterAuthPlugin => ({
  id: 'cli-login',
  hooks: {
    before: [
      {
        matcher: ({ path }) => REVIEW_PATHS.has(path ?? ''),
        handler: createAuthMiddleware(requireActingAdmin),
      },
    ],
    after: [
      {
        matcher: ({ path }) => path === '/device/token',
        handler: createAuthMiddleware(markDeviceSessionTwoFactorVerified),
      },
      {
        matcher: ({ path }) => path === '/device',
        handler: createAuthMiddleware(addDeviceCodeExpiry),
      },
    ],
  },
});

// The only routes the CLI calls with its token: `whoami` and the admin gate read the auth session, `logout` ends it.
const BEARER_PATHS = new Set(['/get-session', '/sign-out']);

/**
 * better-auth's bearer plugin, held to the CLI's routes. Before hooks never see the auth session a
 * bearer token names, so anywhere else it would walk past every guard that reads one.
 */
export const cliBearerPlugin = (): BetterAuthPlugin => {
  const [{ matcher, handler }] = bearer().hooks.before;
  const onCliRoute: typeof matcher = (ctx) => BEARER_PATHS.has(ctx.path ?? '') && matcher(ctx);
  return {
    id: 'cli-bearer',
    hooks: {
      before: [
        { matcher: onCliRoute, handler },
        {
          // The CLI session's expiry is fixed at approval; a refresh would push it out to the full default.
          matcher: onCliRoute,
          handler: createAuthMiddleware(async () => ({
            context: { query: { disableRefresh: true } },
          })),
        },
      ],
    },
  };
};
