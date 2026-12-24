import { cn } from '@/shared/utils/cn';

const Skeleton = ({ className, ...props }: React.ComponentProps<'div'>) => (
  <div
    data-slot="skeleton"
    className={cn('animate-pulse rounded-sm bg-raised', className)}
    {...props}
  />
);

export { Skeleton };
