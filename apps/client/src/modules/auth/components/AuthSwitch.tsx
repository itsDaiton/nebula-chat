import type { AuthSwitchProps } from '@/modules/auth/types/types';
import { Button } from '@/shared/components/ui/button';

export const AuthSwitch = ({ prompt, action, onSwitch }: AuthSwitchProps) => (
  <p className="mt-4 text-center text-sm text-muted-foreground">
    {prompt}{' '}
    <Button
      variant="link"
      className="relative h-auto p-0 text-sm font-normal text-foreground underline underline-offset-3 max-sm:after:absolute max-sm:after:-inset-x-2 max-sm:after:-inset-y-3"
      onClick={onSwitch}
    >
      {action}
    </Button>
  </p>
);
