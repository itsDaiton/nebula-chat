/** A User's role (better-auth's admin plugin); `user` is the default. */
export const USER_ROLES = ['admin', 'user'] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const DEFAULT_USER_ROLE: UserRole = 'user';

export const ADMIN_ROLE: UserRole = 'admin';

/** The role of a Message in a Session. */
export const MESSAGE_ROLES = ['user', 'assistant'] as const;

export type MessageRole = (typeof MESSAGE_ROLES)[number];
