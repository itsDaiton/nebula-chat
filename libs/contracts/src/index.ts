// Jobs: what the server enqueues and the worker consumes (ADR-0013)
export { DIRECT_REPLY_QUEUE, directReplyJobSchema } from './jobs/directReply';
export type { DirectReplyJob } from './jobs/directReply';
export {
  DEFAULT_RUN_JOB_ATTEMPTS,
  DEFAULT_RUN_JOB_BACKOFF_MS,
  RUN_QUEUE,
  runJobOptions,
  runJobSchema,
} from './jobs/run';
export type { RunJob } from './jobs/run';
export {
  briefSchema,
  languageOutputSchema,
  sessionOutputSchema,
  stepPayloadSchemas,
} from './runs/record';
export type { Brief, LanguageOutput, SessionOutput } from './runs/record';
export {
  CLARIFYING_QUESTION_TIMEOUT_QUEUE,
  clarifyingQuestionTimeoutJobId,
  clarifyingQuestionTimeoutJobSchema,
} from './jobs/questionTimeout';
export type { ClarifyingQuestionTimeoutJob } from './jobs/questionTimeout';
export { PURGE_QUEUE, PURGE_SCHEDULER_ID, purgeJobId, purgeJobSchema } from './jobs/purge';
export type { OwnKeyRefs } from './ownKeyRefs';
export { RUN_PROVIDERS } from './runs/providers';
export { OWN_KEY_VALIDATION_QUEUE, ownKeyValidationJobSchema } from './jobs/keyValidation';
export type { OwnKeyValidationJob } from './jobs/keyValidation';
export { OWN_KEY_REWRAP_QUEUE, ownKeyRewrapJobSchema } from './jobs/keyRewrap';
// Reply streams: what the worker appends and the server relays (ADR-0014)
export {
  replyStreamEventSchema,
  serializeReplyStreamEvent,
  parseReplyStreamEvent,
} from './events/reply';
export { replyUsageSchema } from './events/reply';
export type { ReplyStreamEvent, ReplyUsage } from './events/reply';
// Live channel: what the server tells an open tab has changed (ADR-0040)
export {
  LIVE_CLOSE_MAX_LIFETIME,
  LIVE_CLOSE_OVER_CAP,
  LIVE_CLOSE_REVOKED,
  parseLiveEvent,
  serializeLiveEvent,
} from './events/live';
export type { LiveEvent } from './events/live';

// The model catalog: the Models a Session may be bound to, with their limits and prices (ADR-0030)
export {
  DEFAULT_MODELS,
  MODEL_CATALOG,
  MODEL_CATALOG_HASH,
  MODEL_CATALOG_VERSION,
  MODEL_IDS,
  findModel,
  getModel,
  modelIdSchema,
  modelProviderSchema,
} from './models/load';
export type { Model, ModelProvider } from './models/load';
export { EFFORT_LEVELS, parameterDeclarationSchema, parametersSchema } from './models/parameters';
export type { Effort, ModelParameters, ResolvedParameters } from './models/parameters';
export { resolveParameters } from './models/resolveParameters';
export type { ParameterRefusal } from './models/resolveParameters';
export { estimateCost } from './models/estimateCost';
// Vocabularies every process agrees on: roles, statuses, limits and the auth error codes
export { ADMIN_ROLE, DEFAULT_USER_ROLE, MESSAGE_ROLES, USER_ROLES } from './roles';
export type { MessageRole, UserRole } from './roles';
export {
  OWN_KEY_PROVIDERS,
  OWN_KEY_STATUSES,
  REPLY_MODES,
  RUN_END_STATUSES,
  RUN_STATUSES,
  STEP_PHASES,
  STEP_STATUSES,
} from './statuses';
export type {
  OwnKeyProvider,
  OwnKeyStatus,
  RunEndStatus,
  RunStatus,
  StepPhase,
  StepStatus,
} from './statuses';
export {
  CLI_CLIENT_ID,
  DEVICE_USER_CODE_LENGTH,
  MAX_PROFILE_IMAGE_BYTES,
  OWN_KEY_MAX_LENGTH,
  OWN_KEY_MIN_LENGTH,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  PENDING_DELETION_DAYS,
  PROFILE_IMAGE_CONTENT_TYPES,
  REPLY_STREAM_KEEP_ALIVE_MS,
  SESSION_TITLE_FROM_MESSAGE_LENGTH,
  SESSION_TITLE_MAX_LENGTH,
  SOCIAL_PROVIDERS,
} from './limits';
export type { SocialProvider } from './limits';
export { MOCK_MODES, MOCK_SCENARIOS } from './mockSession';
export type { MockMode, MockScenarioId, MockScenarioIdIn } from './mockSession';
export { AUTH_ERROR_CODES } from './authCodes';
export { WORKER_PRESENCE_CHANNEL } from './workerPresence';
export { formatBanNotice, parseBanNotice } from './banNotice';
