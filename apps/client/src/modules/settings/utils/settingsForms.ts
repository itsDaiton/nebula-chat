import { authClient } from '@/libs/auth/client';
import type { AuthFormConfig } from '@/modules/auth/types/types';
import { confirmPasswordField, passwordField } from '@/modules/auth/utils/authForms';
import type {
  ChangePasswordValues,
  ConfirmDeleteAccountValues,
  DeleteAccountValues,
} from '@/modules/settings/types/types';
import {
  changePasswordSchema,
  confirmDeleteAccountSchema,
  deleteAccountSchema,
} from '@/modules/settings/utils/settingsSchemas';
import { resources } from '@/resources';

const { fields } = resources.auth;
const { changePassword, account } = resources.settings;
const { deleteAccount } = account;

/** A Registered user's Password change; the new password keeps the name `password` the error map targets. */
export const CHANGE_PASSWORD_FORM: AuthFormConfig<ChangePasswordValues> = {
  label: changePassword.open,
  title: changePassword.title,
  description: changePassword.description,
  submitLabel: changePassword.submit,
  schema: changePasswordSchema,
  fields: [
    {
      name: 'currentPassword',
      label: fields.currentPassword,
      type: 'password',
      autoComplete: 'current-password',
    },
    {
      ...passwordField('new-password'),
      label: fields.newPassword,
      comparedWith: 'currentPassword',
    },
    confirmPasswordField(fields.confirmNewPassword),
  ],
  request: ({ currentPassword, password }) =>
    authClient.changePassword({
      currentPassword,
      newPassword: password,
      revokeOtherSessions: true,
    }),
};

/** Deleting the account of a user with a password; field name matches INVALID_PASSWORD's mapping. */
export const DELETE_ACCOUNT_FORM: AuthFormConfig<DeleteAccountValues> = {
  label: deleteAccount.label,
  title: deleteAccount.dialogTitle,
  description: deleteAccount.passwordHint,
  submitLabel: deleteAccount.confirm,
  schema: deleteAccountSchema,
  fields: [
    {
      name: 'currentPassword',
      label: deleteAccount.passwordHint,
      type: 'password',
      autoComplete: 'current-password',
    },
  ],
  request: ({ currentPassword }) => authClient.deleteUser({ password: currentPassword }),
  destructive: true,
};

/** Deleting the account of a Google/GitHub-only user: their recent sign-in confirms it. */
export const CONFIRM_DELETE_ACCOUNT_FORM: AuthFormConfig<ConfirmDeleteAccountValues> = {
  label: deleteAccount.label,
  title: deleteAccount.dialogTitle,
  description: deleteAccount.noPasswordHint,
  submitLabel: deleteAccount.confirm,
  schema: confirmDeleteAccountSchema,
  fields: [],
  request: () => authClient.deleteUser({}),
  destructive: true,
};
