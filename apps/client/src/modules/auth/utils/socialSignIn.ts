import { SOCIAL_PROVIDERS as SOCIAL_PROVIDER_NAMES } from '@nebula-chat/contracts';
import type { SocialProvider } from '@nebula-chat/contracts';
import type { SocialProviderConfig } from '@/modules/auth/types/types';
import { resources } from '@/resources';

const { social } = resources.auth;

const LABELS: Record<SocialProvider, string> = { github: social.github, google: social.google };

// In the order the buttons are shown.
export const SOCIAL_PROVIDERS: SocialProviderConfig[] = SOCIAL_PROVIDER_NAMES.map((provider) => ({
  provider,
  label: LABELS[provider],
}));

// The `?error=` better-auth's OAuth callback (or the provider, for `access_denied`) redirects with.
const CALLBACK_ERRORS: Partial<Record<string, string>> = {
  access_denied: social.errors.cancelled,
  account_not_linked: social.errors.accountNotLinked,
  email_not_found: social.errors.emailNotFound,
};

/** The copy for a failed provider callback's `?error=` code, or nothing without one. */
export const socialCallbackError = (code: string | undefined) =>
  code ? (CALLBACK_ERRORS[code] ?? social.errors.failed) : undefined;
