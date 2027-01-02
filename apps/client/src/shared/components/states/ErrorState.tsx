import { TriangleAlertIcon } from 'lucide-react';
import { resources } from '@/resources';
import { StateMessage } from '@/shared/components/states/StateMessage';
import { Button } from '@/shared/components/ui/button';
import type { ErrorStateProps } from '@/shared/types/types';

/** Content that failed to load, with the reason and a way to fetch it again. */
export const ErrorState = ({ title, error, onRetry, isRetrying = false }: ErrorStateProps) => (
  <StateMessage
    role="alert"
    icon={TriangleAlertIcon}
    title={title}
    description={error.message}
    action={
      <Button variant="secondary" loading={isRetrying} onClick={onRetry}>
        {resources.common.retry}
      </Button>
    }
  />
);
