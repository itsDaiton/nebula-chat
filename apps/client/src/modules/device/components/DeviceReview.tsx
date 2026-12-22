import { CardSkeleton } from '@/shared/components/form/CardSkeleton';
import { CardStatus } from '@/shared/components/form/CardStatus';
import { DeviceRequestCard } from '@/modules/device/components/DeviceRequestCard';
import { DeviceUnavailable } from '@/modules/device/components/DeviceUnavailable';
import { useDeviceDecision } from '@/modules/device/hooks/useDeviceDecision';
import { useDeviceRequest } from '@/modules/device/hooks/useDeviceRequest';
import { useSecondsLeft } from '@/modules/device/hooks/useSecondsLeft';
import type { DeviceReviewProps } from '@/modules/device/types/types';
import { serverRefusal } from '@/modules/device/utils/deviceRefusal';
import { resources } from '@/resources';

const { device } = resources;

const DECIDED = {
  approve: { title: device.approvedTitle, status: 'success', message: device.approved },
  deny: { title: device.deniedTitle, status: 'error', message: device.denied },
} as const;

/** Loads the device code for an Admin who may approve it, then shows the request or its outcome. */
export const DeviceReview = ({ userCode }: DeviceReviewProps) => {
  const request = useDeviceRequest(userCode);
  const decision = useDeviceDecision(userCode);
  const secondsLeft = useSecondsLeft(request.data?.expires_at);

  if (decision.isSuccess) return <CardStatus {...DECIDED[decision.variables]} />;
  if (request.isPending) return <CardSkeleton label={device.loading} />;
  if (!request.data) {
    return <DeviceUnavailable message={device[serverRefusal(request.error) ?? 'invalid']} />;
  }
  if (request.data.status !== 'pending') return <DeviceUnavailable message={device.handled} />;
  // No client: another Admin claimed the code first. No time left: it expired on screen.
  if (!request.data.client_id || secondsLeft === 0) {
    return <DeviceUnavailable message={device.invalid} />;
  }

  return (
    <DeviceRequestCard
      request={request.data}
      secondsLeft={secondsLeft}
      deciding={decision.isPending ? decision.variables : null}
      hasFailed={decision.isError}
      onDecide={decision.mutate}
    />
  );
};
