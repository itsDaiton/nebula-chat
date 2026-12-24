import { resources } from '@/resources';

export const SessionError = () => (
  <div role="alert" className="grid h-dvh place-items-center text-base text-foreground">
    <p>{resources.auth.sessionFailed}</p>
  </div>
);
