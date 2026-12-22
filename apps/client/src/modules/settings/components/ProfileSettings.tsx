import { useAuth } from '@/modules/auth/hooks/useAuth';
import { ProfileImageSetting } from '@/modules/settings/components/ProfileImageSetting';
import { ProfileNameForm } from '@/modules/settings/components/ProfileNameForm';
import { SettingsGroup } from '@/modules/settings/components/SettingsGroup';

/** The Profile section: the user's image and name. */
export const ProfileSettings = () => {
  const { user } = useAuth();
  const name = user?.name ?? '';

  return (
    <SettingsGroup>
      <ProfileImageSetting name={name} image={user?.image ?? null} />
      <ProfileNameForm name={name} />
    </SettingsGroup>
  );
};
