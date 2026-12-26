// Values a process other than the one that enforces them must agree on: the server validates, the client mirrors.

/** The longest a Session title may be. */
export const SESSION_TITLE_MAX_LENGTH = 200;

/** The part of a first message a new Session's title is cut from; well under the title limit. */
export const SESSION_TITLE_FROM_MESSAGE_LENGTH = 50;

/** The longest a reply stream says nothing: the server then sends a keep-alive, so the client knows it is alive. */
export const REPLY_STREAM_KEEP_ALIVE_MS = 15_000;

/** The image types a Profile image upload may be, by what the bytes decode as rather than the declared type. */
export const PROFILE_IMAGE_CONTENT_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

/** The largest Profile image upload accepted, before processing. */
export const MAX_PROFILE_IMAGE_BYTES = 5 * 1024 * 1024;

/** The length a provider API key may have, after trimming. */
export const OWN_KEY_MIN_LENGTH = 8;
export const OWN_KEY_MAX_LENGTH = 300;

/** better-auth's own bounds for a password, which it reports as `PASSWORD_TOO_SHORT`/`PASSWORD_TOO_LONG`. */
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

/** Days between an Account deletion request and the Purge that erases the User (ADR-0028). */
export const PENDING_DELETION_DAYS = 30;

/** The only OAuth client the device flow serves: the `nebula` CLI (ADR-0029). */
export const CLI_CLIENT_ID = 'nebula-cli';

/** Characters in the one-time code `nebula login` prints; the CLI groups it for reading. */
export const DEVICE_USER_CODE_LENGTH = 8;

/** The social sign-in providers `@nebula-chat/auth` can enable, each only when its OAuth app is configured. */
export const SOCIAL_PROVIDERS = ['github', 'google'] as const;

export type SocialProvider = (typeof SOCIAL_PROVIDERS)[number];
