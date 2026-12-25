import { useAuth } from '@/modules/auth/hooks/useAuth';
import { OwnKeyList } from '@/modules/settings/components/OwnKeyList';
import { resources } from '@/resources';

const { intro, unverified } = resources.settings.ownKeys;

/** The API keys section: one row per provider, for a verified Registered user. */
export const OwnKeysSetting = () => {
  const { user } = useAuth();

  return (
    <div className="flex flex-col gap-3.5">
      <p className="max-w-[60ch] text-sm text-muted-foreground">{intro}</p>
      {user?.emailVerified ? (
        <OwnKeyList />
      ) : (
        <p role="note" className="text-sm">
          {unverified}
        </p>
      )}
    </div>
  );
};
