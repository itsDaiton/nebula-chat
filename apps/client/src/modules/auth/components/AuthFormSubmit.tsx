import type { AuthFormSubmitProps } from '@/modules/auth/types/types';
import { resources } from '@/resources';
import { Button } from '@/shared/components/ui/button';
import { cn } from '@/shared/utils/cn';

export const AuthFormSubmit = ({
  label,
  compact,
  cancel,
  destructive,
  isPending,
}: AuthFormSubmitProps) => {
  const submit = (
    <Button
      type="submit"
      size={compact ? 'default' : 'lg'}
      variant={destructive ? 'destructive-solid' : 'default'}
      loading={isPending}
      className={cn(!cancel && 'mt-1', compact ? 'self-start' : 'w-full')}
    >
      {isPending ? resources.auth.actions.working : label}
    </Button>
  );

  if (!cancel) return submit;

  return (
    <div className="mt-1 flex justify-end gap-2">
      {cancel}
      {submit}
    </div>
  );
};
