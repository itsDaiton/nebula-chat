/** The product name in an email's copy and as the 2FA issuer, so both always agree. */
export const APP_NAME = 'Nebula Chat';

/** How long a verification or password reset link lives; set on better-auth and read by the email copy. */
export const EMAIL_LINK_TTL_HOURS = 1;
export const EMAIL_LINK_TTL_SECONDS = EMAIL_LINK_TTL_HOURS * 60 * 60;
