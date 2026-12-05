import { OWN_KEY_MAX_LENGTH, OWN_KEY_MIN_LENGTH } from '@nebula-chat/contracts';
import { z } from 'zod';
import {
  compareFields,
  confirmsPassword,
  newPassword,
  totpCode,
  userName,
} from '@/modules/auth/utils/authSchemas';
import { resources } from '@/resources';

// Declared here, not in types.ts: types.ts derives its form values from these schemas.
/** The current password and its replacement, as the Password change form holds them. */
export type PasswordReplacement = { currentPassword: string; password: string };

export const profileNameSchema = z.object({ name: userName });

// Providers differ in format, so only the length floor the server enforces is checked here.
export const ownKeySchema = z.object({
  key: z
    .string()
    .trim()
    .min(OWN_KEY_MIN_LENGTH, resources.settings.ownKeys.errors.tooShort)
    .max(OWN_KEY_MAX_LENGTH),
});

export const deleteAccountSchema = z.object({
  currentPassword: z.string().min(1, resources.auth.validation.passwordRequired),
});

// A user with no password confirms with their recent sign-in; there is nothing to fill in.
export const confirmDeleteAccountSchema = z.object({});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, resources.auth.validation.passwordRequired),
    password: newPassword,
    confirmPassword: z.string(),
  })
  .refine(
    ...compareFields<PasswordReplacement>(
      ['currentPassword', 'password'],
      (current, next) => !current || current !== next,
      { path: 'password', message: resources.auth.errors.passwordReused },
    ),
  )
  .refine(...confirmsPassword);

/** The 6 digits an authenticator app shows, typed on the setup and step-up forms. */
export const setupCodeSchema = z.object({ code: totpCode });

export const passwordPromptSchema = z.object({
  password: z.string().min(1, resources.auth.validation.passwordRequired),
});
