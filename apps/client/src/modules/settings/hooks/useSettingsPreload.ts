import { useAuth } from '@/modules/auth/hooks/useAuth';
import { useSessionList } from '@/modules/sessions/hooks/useSessionList';
import { useHasPassword } from '@/modules/settings/hooks/useHasPassword';
import { useOwnKeys } from '@/modules/settings/hooks/useOwnKeys';

/** Reads what the sections show as soon as Settings opens, so the first visit to one does not flash its loading state. */
export const useSettingsPreload = (isOpen: boolean) => {
  const { user, isRegistered } = useAuth();
  const enabled = isOpen && isRegistered;

  useHasPassword({ enabled });
  useSessionList({ archived: true, enabled });
  useOwnKeys({ enabled: enabled && user?.emailVerified === true });
};
