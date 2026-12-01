/** A provider's OAuth app; it redirects back to `${baseURL}/api/auth/callback/<provider>`. */
export type OAuthCredentials = {
  clientId: string;
  clientSecret: string;
};

/** The social sign-in providers Nebula Chat supports, each enabled by its credentials. */
export type SocialProviderCredentials = {
  google?: OAuthCredentials;
  github?: OAuthCredentials;
};

/**
 * Each provider with `overrideUserInfoOnSignIn` off: its profile image fills `image` when the user is
 * created and a later sign-in never refreshes it, so an uploaded Profile image sticks (NEB-473).
 */
export const withProviderImageKept = (providers: SocialProviderCredentials) =>
  Object.fromEntries(
    Object.entries(providers).map(([provider, credentials]) => [
      provider,
      { ...credentials, overrideUserInfoOnSignIn: false },
    ]),
  );
