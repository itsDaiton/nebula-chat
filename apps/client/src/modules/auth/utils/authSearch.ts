import { z } from 'zod';
import { optionalSearchError, optionalSearchText } from '@/routing/searchParams';

// `error` and `error_description`: what better-auth's `errorCallbackURL` adds after a failed social sign-in.
// `pending` and `restoreToken`: a social sign-in found the User in Pending deletion (the Purge date, the restore token).
// `device`: the CLI code a Guest came to approve; signing in returns to `/device` with it.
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
