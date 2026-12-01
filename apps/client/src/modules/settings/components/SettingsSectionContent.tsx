import { useAuth } from '@/modules/auth/hooks/useAuth';
import { AccountIdSetting } from '@/modules/settings/components/AccountIdSetting';
import { AdminRequirementNote } from '@/modules/settings/components/AdminRequirementNote';
import { AppearanceSetting } from '@/modules/settings/components/AppearanceSetting';
import { ArchivedSessionsSetting } from '@/modules/settings/components/ArchivedSessionsSetting';
import { DeleteAccountSetting } from '@/modules/settings/components/DeleteAccountSetting';
import { OwnKeysSetting } from '@/modules/settings/components/OwnKeysSetting';
import { PasswordSetting } from '@/modules/settings/components/PasswordSetting';
import { ProfileImageSetting } from '@/modules/settings/components/ProfileImageSetting';
import { ProfileNameForm } from '@/modules/settings/components/ProfileNameForm';
import { SettingsGroup } from '@/modules/settings/components/SettingsGroup';
import { SignOutEverywhereSetting } from '@/modules/settings/components/SignOutEverywhereSetting';
import { TwoFactorSetting } from '@/modules/settings/components/TwoFactorSetting';
import type { SettingsSectionId } from '@/modules/settings/types/types';

/** The body of the active section. */
export const SettingsSectionContent = ({ section }: { section: SettingsSectionId }) => {
  const { user, adminRequirement } = useAuth();

  switch (section) {
    case 'profile':
      return (
        <SettingsGroup>
          <ProfileImageSetting name={user?.name ?? ''} image={user?.image ?? null} />
          <ProfileNameForm name={user?.name ?? ''} />
        </SettingsGroup>
      );
    case 'security':
      return (
        <div className="flex flex-col gap-4">
          <AdminRequirementNote requirement={adminRequirement} />
          <SettingsGroup>
            <PasswordSetting />
            <TwoFactorSetting />
            <SignOutEverywhereSetting />
          </SettingsGroup>
        </div>
      );
    case 'archived':
      return <ArchivedSessionsSetting />;
    case 'keys':
      return <OwnKeysSetting />;
    case 'appearance':
      return <AppearanceSetting />;
    case 'account':
      return (
        <div className="flex flex-col gap-4">
          <SettingsGroup>
            <AccountIdSetting id={user?.id ?? ''} />
            <DeleteAccountSetting />
          </SettingsGroup>
        </div>
      );
  }
};
