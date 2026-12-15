import { z } from 'zod';
import { optionalSearchError, optionalSearchText } from '@/routing/searchParams';

// `error`/`error_description` come from better-auth's `errorCallbackURL`; `pending`/`restoreToken` from a social sign-in
// that found the User in Pending deletion; `device` is the CLI code a Guest came to approve.
export const authSearchSchema = z.object({
  device: optionalSearchText,
  error: optionalSearchError,
  error_description: optionalSearchText,
  pending: optionalSearchText,
  restoreToken: optionalSearchText,
});

// better-auth redirects the emailed link here with `?token`, or `?error` once it rejected it.
export const resetPasswordSearchSchema = z.object({
  token: optionalSearchText,
  error: optionalSearchError,
});

// better-auth verifies the emailed token itself and redirects here, adding `?error` on a rejection.
export const verifyEmailSearchSchema = z.object({
  error: optionalSearchError,
});
