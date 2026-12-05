import { betterAuth } from 'better-auth';
import type { Auth, User as BetterAuthUser, Session as BetterAuthSession } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { createAuthMiddleware } from 'better-auth/api';
import {
  admin,
  anonymous,
  deviceAuthorization,
  haveIBeenPwned,
  openAPI,
  twoFactor,
} from 'better-auth/plugins';
import {
  users,
  session,
  account,
  verification,
  twoFactor as twoFactorTable,
  deviceCode,
} from '@nebula-chat/db';
import {
  CLI_CLIENT_ID,
  DEVICE_USER_CODE_LENGTH,
  DEFAULT_USER_ROLE,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  formatBanNotice,
} from '@nebula-chat/contracts';
import type { DbClient } from '@nebula-chat/db';
import type { AuthStore } from '@nebula-chat/redis';
import type { Logger } from '@nebula-chat/otel';
import { createPendingDeletionSessionHook } from './accountDeletion/pendingDeletionSession';
import { pendingDeletionSignInPlugin } from './accountDeletion/pendingDeletionSignIn';
import { restoreAccountPlugin } from './accountDeletion/restoreAccount';
import type { OnUserDeleted } from './accountDeletion/userDeletion';
import { userDeletionHooks } from './accountDeletion/userDeletion';
import { adminTrustDevicePlugin } from './adminTrustDevice';
import { ADMIN_ROLES } from './adminRoles';
import { passwordResetEmail, verificationEmail } from './authEmails';
import { createBeforeHook } from './beforeHook';
import { claimSessions } from './claim';
import { cliBearerPlugin, cliLoginPlugin } from './cliLogin';
import { toBetterAuthLogHandler } from './logger';
import { markEmailVerified } from './markEmailVerified';
import type { EmailSender } from './resend';
import { withProviderImageKept } from './socialProviders';
import type { SocialProviderCredentials } from './socialProviders';
import { APP_NAME, EMAIL_LINK_TTL_SECONDS } from './emailLink';
import { markTwoFactorVerifiedSession } from './twoFactorSession';

// Per client IP, keyed by path; `window` is in seconds. A custom rule replaces better-auth's default for that path.
const AUTH_RATE_LIMIT_RULES = {
  '/sign-in/anonymous': { window: 60 * 60, max: 5 },
  '/two-factor/*': { window: 60, max: 5 },
  '/device/code': { window: 60, max: 5 },
};

/**
 * Everything the lib needs to build an instance; it never reads `process.env`, the server resolves these from its own env.
 * The Guest message allowance is enforced in the chat send pre-handler (ADR-0010 §4), not here.
 */
export type CreateAuthConfig = {
  /** The Drizzle client from `@nebula-chat/db` (better-auth owns the auth tables). */
  db: DbClient;
  /**
   * The Redis-backed `authStore` as better-auth's `SecondaryStorage`: sessions, verification records and rate-limit counters (ADR-0010 §3).
   */
  authStore: AuthStore;
  /**
   * Injected `@nebula-chat/otel` logger, the sink for better-auth's internal logs; the lib never touches `console`.
   */
  logger: Logger;
  /** `BETTER_AUTH_SECRET` — signs sessions and the session cookie cache. */
  secret: string;
  /** `BETTER_AUTH_URL` — the app's base URL, used for cookies/redirects. */
  baseURL: string;
  /** Origins allowed to call the auth endpoints (CSRF protection). */
  trustedOrigins?: string[];
  /** Serves better-auth's OpenAPI reference (`/reference`, `/open-api/generate-schema`); off by default. */
  apiDocsEnabled?: boolean;
  /** Delivers the verification and reset emails — Resend in production (ADR-0021). */
  sendEmail: EmailSender;
  /** Client page an OAuth callback that cannot reach its own `errorCallbackURL` redirects to. */
  errorURL?: string;
  /** Client page where an Admin approves a `nebula login`; the device flow's verification URL. */
  deviceVerificationURL?: string;
  /** OAuth apps for social sign-in; a provider left out is not offered (`PROVIDER_NOT_FOUND`). */
  socialProviders?: SocialProviderCredentials;
  /** Deletes what a deleted User kept outside Postgres, once the row is gone; a rejection is only logged. */
  onUserDeleted?: OnUserDeleted;
};

/**
 * Builds the configured better-auth instance: Drizzle adapter over `@nebula-chat/db`, Redis `authStore` as secondary storage with rate limiting,
 * and the anonymous (Guest claim), Have I Been Pwned, OpenAPI, email/password, social and delete-user setup below.
 */
export const createAuth = ({
  db,
  authStore,
  logger,
  secret,
  baseURL,
  trustedOrigins,
  apiDocsEnabled = false,
  sendEmail,
  errorURL,
  deviceVerificationURL,
  socialProviders = {},
  onUserDeleted,
}: CreateAuthConfig): Auth =>
  // better-auth 1.7 made `Auth` generic and invariant, so the inferred instance no longer widens to the base `Auth` we expose;
  // cast back, which is safe since only the options generic differs.
  betterAuth({
    secret,
    baseURL,
    trustedOrigins,
    // Route better-auth's internal logs through the injected Pino logger.
    logger: {
      log: toBetterAuthLogHandler(logger),
    },
    database: drizzleAdapter(db, {
      provider: 'pg',
      schema: { users, session, account, verification, twoFactor: twoFactorTable, deviceCode },
    }),
    user: {
      modelName: 'users',
      // Settings → Delete account: the password confirms it, or for a user without one a
      // sign-in under a day old. The `/delete-user` before hook then starts a Pending deletion
      // (ADR-0028) instead of deleting, so these hooks only run for the Purge that follows.
      deleteUser: {
        enabled: true,
        ...(onUserDeleted && userDeletionHooks(db, logger, onUserDeleted)),
      },
      additionalFields: {
        // Where our upload sits in storage; unset means `image` is a provider URL or empty.
        profileImageKey: { type: 'string', required: false, input: false, returned: false },
        // An Admin's private note on a ban; the admin module writes it, so no User can read or set it.
        banNote: { type: 'string', required: false, input: false, returned: false },
      },
    },
    advanced: {
      database: {
        generateId: 'uuid',
      },
      // Render keeps a client-sent X-Forwarded-For, so it is spoofable; Cloudflare's edge
      // sets CF-Connecting-IP itself, which keys the rate limiter per real client.
      ipAddress: { ipAddressHeaders: ['cf-connecting-ip'] },
      // Fire-and-forget on a long-lived Node server; better-auth catches and logs a rejection.
      backgroundTasks: {
        handler: (promise) => {
          void promise;
        },
      },
    },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: PASSWORD_MIN_LENGTH,
      maxPasswordLength: PASSWORD_MAX_LENGTH,
      sendResetPassword: async ({ user, url }) =>
        sendEmail(await passwordResetEmail({ user, url })),
      resetPasswordTokenExpiresIn: EMAIL_LINK_TTL_SECONDS,
      revokeSessionsOnPasswordReset: true,
      // The reset link was emailed to this address, so following it proves ownership.
      onPasswordReset: ({ user }) => markEmailVerified(db, user.id),
    },
    socialProviders: withProviderImageKept(socialProviders),
    account: {
      // A link never copies the provider's profile, so it can't replace an uploaded Profile image.
      accountLinking: { updateUserInfoOnLink: false },
    },
    // Without it, a callback with no usable OAuth state lands on better-auth's own error page.
    ...(errorURL && { onAPIError: { errorURL } }),
    emailVerification: {
      expiresIn: EMAIL_LINK_TTL_SECONDS,
      sendOnSignUp: true,
      autoSignInAfterVerification: true,
      sendVerificationEmail: async ({ user, url }) =>
        sendEmail(await verificationEmail({ user, url })),
    },
    hooks: {
      before: createBeforeHook(db),
      after: createAuthMiddleware(markTwoFactorVerifiedSession),
    },
    databaseHooks: {
      session: { create: { before: createPendingDeletionSessionHook(db, errorURL) } },
    },
    // `authStore` already has better-auth's SecondaryStorage shape; `increment` sets its expiry only on create, the fixed window the rate limiter needs.
    secondaryStorage: authStore,
    session: {
      cookieCache: {
        enabled: true,
      },
      additionalFields: {
        // Set only by the after hook once a code is verified; the admin gate reads it (ADR-0027 §2).
        twoFactorVerified: { type: 'boolean', required: false, defaultValue: false, input: false },
      },
    },
    rateLimit: {
      enabled: true,
      storage: 'secondary-storage',
      customRules: AUTH_RATE_LIMIT_RULES,
    },
    plugins: [
      anonymous({
        onLinkAccount: async ({ anonymousUser, newUser }) => {
          // Claim the Guest's Sessions into the linked account BEFORE the
          // anonymous row is cleaned up (ADR-0010 §2).
          await claimSessions(db, {
            fromUserId: anonymousUser.user.id,
            toUserId: newUser.user.id,
          });
        },
      }),
      // /reset-password is breach-checked by the before hook, ahead of token consumption.
      haveIBeenPwned({ paths: ['/sign-up/email', '/change-password'] }),
      // Scalar UI at `/api/auth/reference` and the OpenAPI 3.1 schema at `/api/auth/open-api/generate-schema`,
      // reached through the server's `/api/auth/*` passthrough; only when the server's docs flag is on.
      ...(apiDocsEnabled ? [openAPI()] : []),
      // Impersonation stays off (ADR-0027 §5); the before hook refuses the plugin's HTTP endpoints, so only `auth.api.*` reaches it.
      admin({
        defaultRole: DEFAULT_USER_ROLE,
        roles: ADMIN_ROLES,
        // The sign-in's `BANNED_USER` error carries this message, so the client can show the reason and end.
        bannedUserMessage: ({ banReason, banExpires }) =>
          formatBanNotice(banReason, banExpires ? new Date(banExpires as Date) : null),
      }),
      restoreAccountPlugin(db),
      // TOTP and backup codes only; a trusted device lasts better-auth's default 30 days.
      twoFactor({ issuer: APP_NAME }),
      // After `twoFactor()`, so its after hook sees the challenge it answers with.
      adminTrustDevicePlugin(),
      // After `twoFactor`, so its hooks see the sign-in once the plugin has had its say.
      pendingDeletionSignInPlugin(db),
      // The CLI has no cookie jar: it sends its auth session token as a bearer token.
      cliBearerPlugin(),
      // `nebula login` (ADR-0029): the CLI polls every 5 seconds for a code that lasts 10 minutes.
      deviceAuthorization({
        expiresIn: '10m',
        interval: '5s',
        userCodeLength: DEVICE_USER_CODE_LENGTH,
        validateClient: (clientId) => clientId === CLI_CLIENT_ID,
        ...(deviceVerificationURL && { verificationUri: deviceVerificationURL }),
      }),
      // After `deviceAuthorization`, so its hooks see what the plugin answered.
      cliLoginPlugin(),
    ],
  }) as unknown as Auth;

/**
 * The instance type `createAuth` returns, annotated as the base `Auth` because the inferred type's plugin options aren't portable in `.d.ts` emit (TS2883).
 */
export type AuthInstance = Auth;

/**
 * The user record as the server sees it: better-auth's `User` plus the anonymous plugin's `isAnonymous`, which `requireRegistered` reads.
 */
export type User = BetterAuthUser & {
  /** `true` for a Guest (anonymous plugin); falsy/absent for a Registered user. */
  isAnonymous?: boolean | null;
  /** The admin plugin's role: `admin` or `user`. */
  role?: string | null;
  banned?: boolean | null;
  twoFactorEnabled?: boolean | null;
};

/** The session record as seen by the server. */
export type Session = BetterAuthSession & {
  /** Set once a second factor was verified on this auth session; a trusted-device or social sign-in leaves it false. */
  twoFactorVerified?: boolean | null;
};

/** `{ session, user }` — the shape `auth.api.getSession()` resolves to. */
export type SessionData = {
  session: Session;
  user: User;
};
