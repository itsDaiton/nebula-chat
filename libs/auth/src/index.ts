// Auth factory + inferred types
export { createAuth } from './auth';
export type { AuthInstance, SessionData, User } from './auth';
export type { SocialProviderCredentials } from './socialProviders';

// The Admin rule `/api/admin/*` and the CLI device approval share (ADR-0027 §2)
export { findAdminRefusal } from './adminRefusal';
// Account deletion: what of a deleted User lives outside Postgres
export type { OnUserDeleted } from './accountDeletion/userDeletion';

// Session claim (the anonymous → registered handoff, ADR-0010 §2)
// Transactional email (verification + password reset, ADR-0021)
export { createResendEmailSender } from './resend';
