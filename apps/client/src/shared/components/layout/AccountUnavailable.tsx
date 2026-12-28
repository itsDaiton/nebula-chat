import { useReconnect } from '@/modules/auth/hooks/useReconnect';
import { resources } from '@/resources';
import { Button } from '@/shared/components/ui/button';

/** The account area while no session can be had: no Sign in, which needs the same service. */
export const AccountUnavailable = () => {
  const { retry, isRetrying } = useReconnect();

  return (
    <div className="flex shrink-0 flex-col gap-3 px-1.5 pt-4 pb-1.5">
      <div className="leading-tight">
        <p className="text-sm font-medium">{resources.account.unavailable}</p>
        <p className="text-xs text-muted-foreground">{resources.account.unavailableHint}</p>
      </div>
      <Button variant="secondary" className="h-9 bg-hover" loading={isRetrying} onClick={retry}>
        {resources.common.retry}
      </Button>
    </div>
  );
};
