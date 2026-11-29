import { useNow } from '@/shared/hooks/useNow';

/** Whole seconds until `expiresAt`, re-read every second and never below zero; zero without an expiry. */
export const useSecondsLeft = (expiresAt: string | undefined) => {
  const now = useNow(1000);
  if (!expiresAt) return 0;
  return Math.max(0, Math.floor(Date.parse(expiresAt) / 1000) - Math.floor(now / 1000));
};
