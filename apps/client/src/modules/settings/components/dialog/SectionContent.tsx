import { useAuth } from '@/modules/auth/hooks/useAuth';
import { AccountId } from '@/modules/settings/components/account/AccountId';
import { AdminNote } from '@/modules/settings/components/account/AdminNote';
import { AppearanceSetting } from '@/modules/settings/components/appearance/AppearanceSetting';
import { ArchivedSessions } from '@/modules/settings/components/account/ArchivedSessions';
import { DeleteAccount } from '@/modules/settings/components/account/DeleteAccount';
import { OwnKeys } from '@/modules/settings/components/ownKeys/OwnKeys';
import { PasswordSetting } from '@/modules/settings/components/password/PasswordSetting';
import { ProfileSettings } from '@/modules/settings/components/profile/ProfileSettings';
import { SettingsGroup } from '@/modules/settings/components/dialog/SettingsGroup';
import { SignOutEverywhere } from '@/modules/settings/components/account/SignOutEverywhere';
import { TwoFactorSetting } from '@/modules/settings/components/twoFactor/TwoFactorSetting';
import type { SettingsSectionId } from '@/modules/settings/types/types';

/** The body of the active section. */
export const SectionContent = ({ section }: { section: SettingsSectionId }) => {
  const { user, adminRequirement } = useAuth();

  switch (section) {
    case 'profile':
      return <ProfileSettings />;
    case 'security':
      return (
        <div className="flex flex-col gap-3.5">
          <AdminNote requirement={adminRequirement} />
          <SettingsGroup>
            <PasswordSetting />
            <TwoFactorSetting />
            <SignOutEverywhere />
          </SettingsGroup>
        </div>
      );
    case 'archived':
      return <ArchivedSessions />;
    case 'keys':
      return <OwnKeys />;
    case 'appearance':
      return <AppearanceSetting />;
    case 'account':
      return (
        <SettingsGroup>
          <AccountId id={user?.id ?? ''} />
          <DeleteAccount />
        </SettingsGroup>
      );
  }
};
