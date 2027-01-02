// Jobs: what the server enqueues and the worker consumes (ADR-0013)
export { DIRECT_REPLY_QUEUE, directReplyJobSchema } from './directReplyJob';
export type { DirectReplyJob } from './directReplyJob';
export {
  DEFAULT_RUN_JOB_ATTEMPTS,
  DEFAULT_RUN_JOB_BACKOFF_MS,
  RUN_QUEUE,
  runJobOptions,
  runJobSchema,
} from './runJob';
export type { RunJob } from './runJob';
export {
  briefSchema,
  languageOutputSchema,
  sessionOutputSchema,
  stepPayloadSchemas,
} from './runRecord';
export type { Brief, LanguageOutput, SessionOutput } from './runRecord';
export {
  CLARIFYING_QUESTION_TIMEOUT_QUEUE,
  clarifyingQuestionTimeoutJobId,
  clarifyingQuestionTimeoutJobSchema,
} from './clarifyingQuestionTimeoutJob';
export type { ClarifyingQuestionTimeoutJob } from './clarifyingQuestionTimeoutJob';
export { PURGE_QUEUE, PURGE_SCHEDULER_ID, purgeJobId, purgeJobSchema } from './purgeJob';
export type { OwnKeyRefs } from './ownKeyRefs';
export { RUN_PROVIDERS } from './runProviders';
export { OWN_KEY_VALIDATION_QUEUE, ownKeyValidationJobSchema } from './ownKeyValidationJob';
export type { OwnKeyValidationJob } from './ownKeyValidationJob';
export { OWN_KEY_REWRAP_QUEUE, ownKeyRewrapJobSchema } from './ownKeyRewrapJob';
// Reply streams: what the worker appends and the server relays (ADR-0014)
export {
  replyStreamEventSchema,
  serializeReplyStreamEvent,
  parseReplyStreamEvent,
} from './replyStreamEvent';
export { replyUsageSchema } from './replyStreamEvent';
export type { ReplyStreamEvent, ReplyUsage } from './replyStreamEvent';
// Live channel: what the server tells an open tab has changed (ADR-0040)
export {
  LIVE_CLOSE_MAX_LIFETIME,
  LIVE_CLOSE_OVER_CAP,
  LIVE_CLOSE_REVOKED,
  parseLiveEvent,
  serializeLiveEvent,
} from './liveEvent';
export type { LiveEvent } from './liveEvent';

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
} from './models/modelCatalog';
export type { Model, ModelProvider } from './models/modelCatalog';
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
export type { MockMode, MockScenarioId } from './mockSession';
export { AUTH_ERROR_CODES } from './authCodes';
export { WORKER_PRESENCE_CHANNEL } from './workerPresence';
export { formatBanNotice, parseBanNotice } from './banNotice';
