import { createFileRoute } from '@tanstack/react-router';
import { DevicePage } from '@/modules/device/DevicePage';
import { requireSignedIn } from '@/modules/device/utils/deviceGuard';
import { deviceSearchSchema } from '@/modules/device/utils/deviceSearch';

// Where an Admin approves a `nebula login`; a Guest signs in first and comes back.
export const Route = createFileRoute('/_app/device')({
  validateSearch: deviceSearchSchema,
  beforeLoad: ({ search }) => requireSignedIn(search.user_code),
  component: DevicePage,
});
