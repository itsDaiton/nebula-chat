// The statuses and phases the database stores, the worker writes and the server and client read.

/** How every reply in a Session is produced (Reply mode, GLOSSARY.md). */
export const REPLY_MODES = ['direct', 'run'] as const;

export type ReplyMode = (typeof REPLY_MODES)[number];

export const RUN_STATUSES = [
  'queued',
  'running',
  'waiting',
  'completed',
  'partial',
  'failed',
  'cancelled',
] as const;

export type RunStatus = (typeof RUN_STATUSES)[number];

/** The statuses a Run ends in, as the `run-finished` event reports them. */
export const RUN_END_STATUSES = ['completed', 'partial', 'failed', 'cancelled'] as const;

export type RunEndStatus = (typeof RUN_END_STATUSES)[number];

export const STEP_PHASES = ['intake', 'orchestrator', 'delegate', 'tool', 'output'] as const;

export type StepPhase = (typeof STEP_PHASES)[number];

export const STEP_STATUSES = ['running', 'completed', 'failed'] as const;

export type StepStatus = (typeof STEP_STATUSES)[number];

/** The statuses a Step ends in, as the `step-finished` event reports them. */
export const STEP_END_STATUSES = ['completed', 'failed'] as const satisfies readonly StepStatus[];

export const OWN_KEY_PROVIDERS = ['openai', 'anthropic'] as const;

export type OwnKeyProvider = (typeof OWN_KEY_PROVIDERS)[number];

// `pending` until a validation job passes it; only a `valid` key is ever used for a Model call.
export const OWN_KEY_STATUSES = ['pending', 'valid', 'invalid'] as const;

export type OwnKeyStatus = (typeof OWN_KEY_STATUSES)[number];
