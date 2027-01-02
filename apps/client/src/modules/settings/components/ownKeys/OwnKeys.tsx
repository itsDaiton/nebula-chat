import { useAuth } from '@/modules/auth/hooks/useAuth';
import { KeyList } from '@/modules/settings/components/ownKeys/KeyList';
import { resources } from '@/resources';

const { intro, unverified } = resources.settings.ownKeys;

/** The API keys section: one row per provider, for a verified Registered user. */
export const OwnKeys = () => {
  const { user } = useAuth();

  return (
    <div className="flex flex-col gap-3.5">
      <p className="max-w-[60ch] text-sm text-muted-foreground">{intro}</p>
      {user?.emailVerified ? (
        <KeyList />
      ) : (
        <p role="note" className="text-sm">
          {unverified}
        </p>
      )}
    </div>
  );
};
