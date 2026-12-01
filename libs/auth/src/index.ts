// Auth factory + inferred types
export { createAuth } from './auth';
export type { CreateAuthConfig, AuthInstance, SessionData, Session, User } from './auth';
export type { OAuthCredentials, SocialProviderCredentials } from './socialProviders';

// The Admin rule `/api/admin/*` and the CLI device approval share (ADR-0027 §2)
export { findAdminRefusal } from './adminRefusal';
export type { AdminCandidate, AdminRefusal } from './adminRefusal';

// Account deletion: what of a deleted User lives outside Postgres
export type { DeletedUser, OnUserDeleted } from './accountDeletion/userDeletion';

// Session claim (the anonymous → registered handoff, ADR-0010 §2)
export { claimSessions } from './claim';
export type { ClaimSessionsParams } from './claim';

// Transactional email (verification + password reset, ADR-0021)
export { createResendEmailSender } from './resend';
export type {
  CreateResendEmailSenderConfig,
  EmailMessage,
  EmailSender,
  InlineImage,
} from './resend';
