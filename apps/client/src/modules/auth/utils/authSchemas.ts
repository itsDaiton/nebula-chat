import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '@nebula-chat/contracts';
import { z } from 'zod';
import { resources } from '@/resources';
import { TOTP_CODE_LENGTH } from '@/shared/config/totp';

const { validation, twoFactor } = resources.auth;

// Declared here, not in types.ts: types.ts derives its form values from these schemas.
/** A new password and its confirmation, as every form that sets one holds them. */
export type PasswordConfirmation = { password: string; confirmPassword: string };

/** The current password and its replacement, as the Password change form holds them. */
/** Where a rule comparing two fields reports, and what it says. */
type FieldComparisonError<Values> = { path: keyof Values & string; message: string };

export const userName = z.string().trim().min(1, validation.nameRequired);

const email = z
  .string()
  .trim()
  .min(1, validation.emailRequired)
  .pipe(z.email(validation.emailInvalid));

export const newPassword = z
  .string()
  .min(PASSWORD_MIN_LENGTH, validation.passwordTooShort)
  .max(PASSWORD_MAX_LENGTH, validation.passwordTooLong);

/**
 * A rule comparing two string fields, its error on `path`. It runs even while other fields
 * are invalid: zod skips an object refinement after any field's issue unless told otherwise.
 */
export const compareFields = <Values extends Record<string, unknown>>(
  [first, second]: [keyof Values & string, keyof Values & string],
  isValid: (first: string, second: string) => boolean,
  { path, message }: FieldComparisonError<Values>,
): Parameters<z.ZodType<Values>['refine']> => [
  (values) => isValid(values[first] as string, values[second] as string),
  {
    path: [path],
    message,
    when: ({ value }) => {
      const values = value as Partial<Values>;
      return typeof values[first] === 'string' && typeof values[second] === 'string';
    },
  },
];

/** The confirmation must repeat `password`; the mismatch shows under `confirmPassword`. */
export const confirmsPassword = compareFields<PasswordConfirmation>(
  ['password', 'confirmPassword'],
  (password, confirmation) => password === confirmation,
  { path: 'confirmPassword', message: validation.passwordMismatch },
);

export const signInSchema = z.object({
  email,
  password: z.string().min(1, validation.passwordRequired),
});

export const signUpSchema = z
  .object({
    name: userName,
    email,
    password: newPassword,
    confirmPassword: z.string(),
  })
  .refine(...confirmsPassword);

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({ password: newPassword, confirmPassword: z.string() })
  .refine(...confirmsPassword);

export const totpCode = z
  .string()
  .regex(new RegExp(String.raw`^\d{${TOTP_CODE_LENGTH}}$`), twoFactor.codeRequired);

export const totpCodeSchema = z.object({
  code: totpCode,
  trustDevice: z.boolean(),
});

export const backupCodeSchema = z.object({
  code: z.string().trim().min(1, twoFactor.backupCodeRequired),
  trustDevice: z.boolean(),
});
