import { useAuth } from '@/modules/auth/hooks/useAuth';
import { ProfileImage } from '@/modules/settings/components/profile/ProfileImage';
import { NameForm } from '@/modules/settings/components/profile/NameForm';
import { SettingsGroup } from '@/modules/settings/components/dialog/SettingsGroup';

/** The Profile section: the user's image and name. */
export const ProfileSettings = () => {
  const { user } = useAuth();
  const name = user?.name ?? '';

  return (
    <SettingsGroup>
      <ProfileImage name={name} image={user?.image ?? null} />
      <NameForm name={name} />
    </SettingsGroup>
  );
};
