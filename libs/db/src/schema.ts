import { sql } from 'drizzle-orm';
import {
  pgTable,
  uuid,
  text,
  timestamp,
  integer,
  boolean,
  index,
  check,
  numeric,
  jsonb,
  unique,
} from 'drizzle-orm/pg-core';
import type { AnyPgColumn } from 'drizzle-orm/pg-core';
import {
  DEFAULT_MODELS,
  DEFAULT_USER_ROLE,
  MESSAGE_ROLES,
  OWN_KEY_PROVIDERS,
  OWN_KEY_STATUSES,
  REPLY_MODES,
  RUN_STATUSES,
  STEP_PHASES,
  STEP_STATUSES,
} from '@nebula-chat/contracts';
import type { Brief, ModelParameters } from '@nebula-chat/contracts';
import { oneOf } from './oneOf';

// better-auth owns this table's shape (modelName `users`): fields match its core user model and its plugins' fields.
// `profileImageKey` is the one server-only field (ADR-0022).
export const users = pgTable(
  'users',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    email: text('email').notNull().unique(),
    emailVerified: boolean('email_verified').notNull().default(false),
    image: text('image'),
    profileImageKey: text('profile_image_key'),
    isAnonymous: boolean('is_anonymous').default(false),
    role: text('role').notNull().default(DEFAULT_USER_ROLE),
    banned: boolean('banned').notNull().default(false),
    banReason: text('ban_reason'),
    // Admins only: never sent to the banned User, unlike `banReason`.
    banNote: text('ban_note'),
    banExpires: timestamp('ban_expires'),
    twoFactorEnabled: boolean('two_factor_enabled').notNull().default(false),
    // Set by Account deletion (ADR-0028); the Purge erases the User 30 days later.
    pendingDeletionAt: timestamp('pending_deletion_at'),
    // When the User last sent a Message, at most hourly; a Guest idle for 30 days is Purged (ADR-0028).
    lastActiveAt: timestamp('last_active_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  // Serves the admin Users list: newest first, keyset-paged on the id.
  (t) => [index('users_created_at_idx').on(t.createdAt.desc(), t.id.desc())],
);

// better-auth core table — one session per active login (or anonymous Guest identity).
export const session = pgTable('session', {
  id: uuid('id').primaryKey().defaultRandom(),
  expiresAt: timestamp('expires_at').notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  impersonatedBy: text('impersonated_by'),
  // Ours, not better-auth's: set once a second factor is verified on this auth session (ADR-0027 §2).
  twoFactorVerified: boolean('two_factor_verified').notNull().default(false),
});

// better-auth core table — one row per linked credential/OAuth provider for a user.
// `password` holds the credential-provider password hash (relocated out of `users`).
export const account = pgTable('account', {
  id: uuid('id').primaryKey().defaultRandom(),
  accountId: text('account_id').notNull(),
  providerId: text('provider_id').notNull(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  idToken: text('id_token'),
  accessTokenExpiresAt: timestamp('access_token_expires_at'),
  refreshTokenExpiresAt: timestamp('refresh_token_expires_at'),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// better-auth core table — email verification tokens / password reset tokens / OTPs.
export const verification = pgTable('verification', {
  id: uuid('id').primaryKey().defaultRandom(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// better-auth two-factor plugin table (model `twoFactor`): the TOTP secret and backup codes, both stored encrypted.
export const twoFactor = pgTable(
  'two_factor',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    secret: text('secret').notNull(),
    backupCodes: text('backup_codes').notNull(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    verified: boolean('verified').default(true),
    failedVerificationCount: integer('failed_verification_count').default(0),
    lockedUntil: timestamp('locked_until'),
  },
  (t) => [index('two_factor_secret_idx').on(t.secret), index('two_factor_user_idx').on(t.userId)],
);

// better-auth device authorization plugin table (model `deviceCode`): one row per `nebula login` awaiting approval.
export const deviceCode = pgTable('device_code', {
  id: uuid('id').primaryKey().defaultRandom(),
  deviceCode: text('device_code').notNull().unique(),
  userCode: text('user_code').notNull().unique(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: timestamp('expires_at').notNull(),
  status: text('status').notNull(),
  lastPolledAt: timestamp('last_polled_at'),
  pollingInterval: integer('polling_interval'),
  clientId: text('client_id'),
  scope: text('scope'),
});

// The domain Session (GLOSSARY.md), not better-auth's `session` table above.
export const sessions = pgTable(
  'sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: text('title').notNull().default('New session'),
    model: text('model').notNull().default(DEFAULT_MODELS.openai),
    // Only what the User set (Parameters, GLOSSARY.md); one left out takes the Model's default.
    parameters: jsonb('parameters').$type<ModelParameters>().notNull().default({}),
    // Fixed with the first Message (Reply mode, GLOSSARY.md, ADR-0035).
    replyMode: text('reply_mode', { enum: REPLY_MODES }).notNull().default('direct'),
    // Answers from a script instead of an LLM (Mock Session, GLOSSARY.md, ADR-0046); set when the Session is created.
    mock: boolean('mock').notNull().default(false),
    // Set while the owner has put the Session away (an Archived Session, GLOSSARY.md).
    archivedAt: timestamp('archived_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [
    check('sessions_reply_mode_check', oneOf(t.replyMode, REPLY_MODES)),
    index('session_user_idx').on(t.userId),
    // Serves the owner's default list: newest first, archived Sessions left out.
    index('session_user_active_idx')
      .on(t.userId, t.createdAt.desc(), t.id.desc())
      .where(sql`${t.archivedAt} is null`),
  ],
);

export const messages = pgTable(
  'messages',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    sessionId: uuid('session_id')
      .references(() => sessions.id, { onDelete: 'cascade' })
      .notNull(),
    role: text('role', { enum: MESSAGE_ROLES }).notNull(),
    content: text('content').notNull(),
    tokenCount: integer('token_count'),
    cached: boolean('cached').default(false).notNull(),
    // The Run that produced an assistant Message; null for a Direct reply and every user Message.
    runId: uuid('run_id').references((): AnyPgColumn => runs.id, { onDelete: 'set null' }),
    // How often a user Message was answered again; a regeneration stores no Message for the allowance to count.
    regenerations: integer('regenerations').default(0).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [
    index('msg_session_idx').on(t.sessionId),
    // Serves the admin Overview's per-day activity counts.
    index('msg_created_at_idx').on(t.createdAt),
    // Serves the Purge: deleting a Run looks up the Messages that point at it.
    index('msg_run_idx')
      .on(t.runId)
      .where(sql`${t.runId} is not null`),
    check('messages_role_check', oneOf(t.role, MESSAGE_ROLES)),
  ],
);

export const MODEL_CALL_OUTCOMES = ['completed', 'failed', 'cancelled'] as const;

export type ModelCallOutcome = (typeof MODEL_CALL_OUTCOMES)[number];

// One Run per user Message that opted into it (ADR-0015); deleted with its Session.
export const runs = pgTable(
  'runs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    sessionId: uuid('session_id')
      .notNull()
      .references(() => sessions.id, { onDelete: 'cascade' }),
    messageId: uuid('message_id')
      .notNull()
      .references((): AnyPgColumn => messages.id, { onDelete: 'cascade' }),
    status: text('status', { enum: RUN_STATUSES }).notNull().default('queued'),
    brief: jsonb('brief').$type<Brief>(),
    tokensUsed: integer('tokens_used').notNull().default(0),
    // Null until the Run budget ticket sets one.
    tokenBudget: integer('token_budget'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    startedAt: timestamp('started_at'),
    finishedAt: timestamp('finished_at'),
  },
  (t) => [
    index('runs_session_idx').on(t.sessionId),
    index('runs_user_idx').on(t.userId),
    // Serves the Purge: deleting a Message looks up its Run.
    index('runs_message_idx').on(t.messageId),
    check('runs_status_check', oneOf(t.status, RUN_STATUSES)),
  ],
);

// One unit of work in a Run, with its full input and output kept for inspection.
export const steps = pgTable(
  'steps',
  {
    id: uuid('id').primaryKey(),
    runId: uuid('run_id')
      .notNull()
      .references(() => runs.id, { onDelete: 'cascade' }),
    turn: integer('turn').notNull().default(0),
    phase: text('phase', { enum: STEP_PHASES }).notNull(),
    name: text('name').notNull(),
    parentStepId: uuid('parent_step_id').references((): AnyPgColumn => steps.id, {
      onDelete: 'cascade',
    }),
    // 1 the first time; a node re-run on resume bumps it.
    attempt: integer('attempt').notNull().default(1),
    input: jsonb('input'),
    output: jsonb('output'),
    tokens: integer('tokens'),
    status: text('status', { enum: STEP_STATUSES }).notNull().default('running'),
    // The error envelope of a failed Step.
    error: jsonb('error'),
    startedAt: timestamp('started_at').defaultNow().notNull(),
    finishedAt: timestamp('finished_at'),
  },
  (t) => [
    index('steps_run_idx').on(t.runId),
    // Serves the Purge: deleting a Step looks up its child Steps.
    index('steps_parent_idx')
      .on(t.parentStepId)
      .where(sql`${t.parentStepId} is not null`),
    check('steps_phase_check', oneOf(t.phase, STEP_PHASES)),
    check('steps_status_check', oneOf(t.status, STEP_STATUSES)),
  ],
);

// Append-only (ADR-0030). References are nullable and set null on delete, so a Purge keeps the row
// without anything that identifies the User.
export const modelCalls = pgTable(
  'model_calls',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    // One call is recorded once: a Direct reply's stream id, a Step's id.
    idempotencyKey: text('idempotency_key').notNull().unique(),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    sessionId: uuid('session_id').references(() => sessions.id, { onDelete: 'set null' }),
    runId: uuid('run_id').references(() => runs.id, { onDelete: 'set null' }),
    stepId: uuid('step_id').references(() => steps.id, { onDelete: 'set null' }),
    // The assistant Message a Direct reply produced; null for a Step's call and for a reply that persisted none.
    messageId: uuid('message_id').references((): AnyPgColumn => messages.id, {
      onDelete: 'set null',
    }),
    // History Messages sent with a Direct reply's call, after packing.
    contextMessages: integer('context_messages'),
    agent: text('agent'),
    provider: text('provider').notNull(),
    model: text('model').notNull(),
    // Input tokens billed at the full rate; the cached ones are counted apart.
    inputTokens: integer('input_tokens').notNull().default(0),
    cachedInputTokens: integer('cached_input_tokens').notNull().default(0),
    outputTokens: integer('output_tokens').notNull().default(0),
    // Part of the output tokens, never added to them.
    reasoningTokens: integer('reasoning_tokens').notNull().default(0),
    // What the call was made with; empty on calls recorded before Parameters were.
    parameters: jsonb('parameters').$type<ModelParameters>().notNull().default({}),
    // Counts come from our own tokenizer because the provider reported none.
    tokensEstimated: boolean('tokens_estimated').notNull().default(false),
    // USD at the catalog price when the call was recorded; a later price change leaves it alone.
    costUsd: numeric('cost_usd', { precision: 12, scale: 6, mode: 'number' }).notNull(),
    durationMs: integer('duration_ms').notNull(),
    outcome: text('outcome', { enum: MODEL_CALL_OUTCOMES }).notNull(),
    // Replayed from the response cache: no provider call, no cost.
    cached: boolean('cached').notNull().default(false),
    // The call ran on the User's Own key, not the Operator key.
    ownKey: boolean('own_key').notNull().default(false),
    // Made in a Mock Session: answered by a script, no cost.
    mock: boolean('mock').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [
    index('model_calls_created_model_idx').on(t.createdAt, t.model),
    index('model_calls_user_idx').on(t.userId),
    // The Spend allowance sums one User's cost over a month range.
    index('model_calls_user_created_idx').on(t.userId, t.createdAt),
    index('model_calls_session_idx').on(t.sessionId),
    index('model_calls_message_idx').on(t.messageId),
    // Serve the Purge: deleting a Run or a Step looks up its Model calls. Partial, since a Direct reply's call has neither.
    index('model_calls_run_idx')
      .on(t.runId)
      .where(sql`${t.runId} is not null`),
    index('model_calls_step_idx')
      .on(t.stepId)
      .where(sql`${t.stepId} is not null`),
    check('model_calls_outcome_check', oneOf(t.outcome, MODEL_CALL_OUTCOMES)),
  ],
);

// A User's Own key (ADR-0037): ciphertext only the worker can decrypt, one per User and provider.
export const ownKeys = pgTable(
  'own_keys',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    provider: text('provider', { enum: OWN_KEY_PROVIDERS }).notNull(),
    // RSA-OAEP ciphertext, base64, under the worker public key of `keyVersion`.
    ciphertext: text('ciphertext').notNull(),
    keyVersion: integer('key_version').notNull(),
    lastFour: text('last_four').notNull(),
    status: text('status', { enum: OWN_KEY_STATUSES }).notNull().default('pending'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [
    unique('own_keys_user_provider_unique').on(t.userId, t.provider),
    // Serves the re-wrap job's walk over keys not at the current version.
    index('own_keys_key_version_idx').on(t.keyVersion),
    check('own_keys_provider_check', oneOf(t.provider, OWN_KEY_PROVIDERS)),
    check('own_keys_status_check', oneOf(t.status, OWN_KEY_STATUSES)),
  ],
);

export const AUDIT_ACTOR_TYPES = ['admin', 'operator', 'system'] as const;

export type AuditActorType = (typeof AUDIT_ACTOR_TYPES)[number];

export const AUDIT_ACTIONS = [
  'admin.granted',
  'user.role_changed',
  'user.banned',
  'user.unbanned',
  'user.restored',
  'session.read',
  'run.read',
  'users.purged',
  'log_level.changed',
] as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[number];

// Append-only (GLOSSARY.md, Audit log): no update or delete path exists in code. The actor is nullable
// (operator and system actions have no User) and set null on delete, so a Purge keeps the entry.
export const auditEntries = pgTable(
  'audit_entries',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    actorType: text('actor_type', { enum: AUDIT_ACTOR_TYPES }).notNull(),
    actorUserId: uuid('actor_user_id').references(() => users.id, { onDelete: 'set null' }),
    action: text('action', { enum: AUDIT_ACTIONS }).notNull(),
    targetType: text('target_type').notNull(),
    targetId: text('target_id').notNull(),
    detail: jsonb('detail').$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [
    index('audit_entries_created_idx').on(t.createdAt),
    index('audit_entries_actor_idx').on(t.actorUserId),
    index('audit_entries_target_idx').on(t.targetType, t.targetId),
    check('audit_entries_actor_type_check', oneOf(t.actorType, AUDIT_ACTOR_TYPES)),
    check('audit_entries_action_check', oneOf(t.action, AUDIT_ACTIONS)),
  ],
);
