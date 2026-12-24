import type { AppearanceValues } from '@/shared/types/types';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode, RefCallback } from 'react';
import type { Control } from 'react-hook-form';
import type { AdminRequirement } from '@/modules/auth/types/types';
import type { OwnKey } from '@/libs/api/generated/model/ownKey';
import type { OwnKeyProvider } from '@/libs/api/generated/model/ownKeyProvider';
import type { z } from 'zod';
import type {
  changePasswordSchema,
  confirmDeleteAccountSchema,
  deleteAccountSchema,
  ownKeySchema,
  passwordPromptSchema,
  profileNameSchema,
  setupCodeSchema,
} from '@/modules/settings/utils/settingsSchemas';

/** The Settings dialog's sections, in nav order. */
export type SettingsSectionId =
  'profile' | 'security' | 'archived' | 'keys' | 'appearance' | 'account';

export type SettingsSection = {
  id: SettingsSectionId;
  label: string;
  icon: LucideIcon;
  guest: boolean;
};

export type SettingsIndexEntry = {
  section: SettingsSectionId;
  label: string;
  keywords: string;
};

export type SettingsNavProps = {
  sections: SettingsSection[];
  activeId: SettingsSectionId | undefined;
  activeRef: RefCallback<HTMLButtonElement>;
  onPick: (id: SettingsSectionId) => void;
};

export type SettingsSearchResultsProps = {
  results: SettingsIndexEntry[];
  sections: SettingsSection[];
  onPick: (id: SettingsSectionId) => void;
};

export type SettingsDialogState = {
  isOpen: boolean;
  section: SettingsSectionId;
  /** What the search box holds; cleared when the dialog closes. */
  query: string;
  /** Opens the dialog on `section`, or on Profile. */
  openSettings: (section?: SettingsSectionId) => void;
  closeSettings: () => void;
  selectSection: (section: SettingsSectionId) => void;
  changeQuery: (query: string) => void;
};

export type PasswordChangeState = {
  isPasswordFormOpen: boolean;
  togglePasswordForm: () => void;
  closePasswordForm: () => void;
};

/** One setting: what it is on the left, its control on the right. */
export type SettingsRowProps = {
  label: ReactNode;
  description?: ReactNode;
  /** The control goes beneath the label rather than beside it, for a wide control. */
  stacked?: boolean;
  children?: ReactNode;
};

export type ProfileNameFormProps = {
  name: string;
};

export type ProfileImageSettingProps = {
  /** The Registered user's name, for the initials shown without a Profile image. */
  name: string;
  image: string | null;
};

export type OwnKeySettingProps = {
  provider: OwnKeyProvider;
  /** The stored key's readable facts, or `undefined` when none is saved. */
  stored: OwnKey | undefined;
};

export type OwnKeyEditState = {
  editing: OwnKeyProvider | null;
  startEditing: (provider: OwnKeyProvider) => void;
  stopEditing: () => void;
};

export type OwnKeyValues = z.infer<typeof ownKeySchema>;

export type AccountIdSettingProps = {
  /** The user's id, a UUID. */
  id: string;
};

export type ProfileNameValues = z.infer<typeof profileNameSchema>;

export type PasswordPromptValues = z.infer<typeof passwordPromptSchema>;

export type SetupCodeValues = z.infer<typeof setupCodeSchema>;

export type PasswordPromptProps = {
  prompt: string;
  submitLabel: string;
  isPending: boolean;
  error?: string;
  onSubmit: (password: string) => void;
  onCancel: () => void;
};

/** Where the two-factor setup stands; the codes and URI exist only until it is done. */
type TwoFactorStep =
  | { name: 'idle' }
  | { name: 'password' }
  | { name: 'scan'; totpURI: string; backupCodes: string[] }
  | { name: 'backup'; backupCodes: string[] }
  | { name: 'disable' }
  | { name: 'regenerate' }
  | { name: 'verify' };

export type TwoFactorSetupState = {
  step: TwoFactorStep;
  goToStep: (step: TwoFactorStep) => void;
  reset: () => void;
};

export type TwoFactorCodeFieldProps = {
  control: Control<SetupCodeValues>;
  isPending: boolean;
  error?: string;
};

export type BackupCodesProps = {
  codes: string[];
  /** Sits at the end of the Copy and Download row. */
  children?: ReactNode;
};

export type SegmentedControlProps<Value extends string> = {
  label: string;
  value: Value;
  options: { value: Value; label: string }[];
  onChange: (value: Value) => void;
};

export type TwoFactorSetupHeaderProps = {
  step?: number;
  text?: string;
  onCancel?: () => void;
};

export type TwoFactorScanStepProps = {
  /** The `otpauth://` URI the QR code and the manual key come from. */
  totpURI: string;
  backupCodes: string[];
};

export type TwoFactorBackupStepProps = {
  backupCodes: string[];
};

export type TwoFactorConfirmStepProps = {
  action: 'disable' | 'regenerate';
};

export type ThemePreviewProps = {
  mode: 'system' | 'light' | 'dark';
};

export type ThemePreviewHalfProps = {
  dark: boolean;
};

export type AdminRequirementNoteProps = { requirement: AdminRequirement | null };

export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;

export type DeleteAccountValues = z.infer<typeof deleteAccountSchema>;

export type ConfirmDeleteAccountValues = z.infer<typeof confirmDeleteAccountSchema>;

export type AppearanceRowProps<Key extends keyof AppearanceValues> = {
  setting: Key;
  /** The row's copy, with a label for every value the store allows. */
  copy: { label: string; description: string } & Record<AppearanceValues[Key], string>;
  values: readonly AppearanceValues[Key][];
};

export type StoredKeyFactsProps = { stored: OwnKey };

export type TwoFactorIdleStepProps = {
  /** Undefined until the user's accounts load. */
  hasPassword: boolean | undefined;
};

export type OwnKeysOptions = { enabled?: boolean };

export type DeleteAccountFormProps = { cancel: ReactNode };
