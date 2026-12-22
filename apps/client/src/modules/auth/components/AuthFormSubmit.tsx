import type { AuthFormSubmitProps } from '@/modules/auth/types/types';
import { resources } from '@/resources';
import { Button } from '@/shared/components/ui/button';
import { cn } from '@/shared/utils/cn';

export const AuthFormSubmit = ({ label, compact, destructive, isPending }: AuthFormSubmitProps) => (
  <Button
    type="submit"
    size={compact ? 'default' : 'lg'}
    variant={destructive ? 'destructive' : 'default'}
    loading={isPending}
    className={cn('mt-2', compact ? 'self-start' : 'w-full')}
  >
    {isPending ? resources.auth.actions.working : label}
  </Button>
);
