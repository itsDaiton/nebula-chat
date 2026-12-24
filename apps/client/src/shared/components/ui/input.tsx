import type * as React from 'react';
import { Input as InputPrimitive } from '@base-ui/react/input';
import { cn } from '@/shared/utils/cn';

const Input = ({ className, type, ...props }: React.ComponentProps<'input'>) => (
  <InputPrimitive
    type={type}
    data-slot="input"
    className={cn(
      'h-[34px] w-full min-w-0 rounded-md px-2.5 py-1 file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground disabled:pointer-events-none max-sm:min-h-11 border border-transparent bg-raised text-lg transition-colors placeholder:text-faint hover:border-border-strong disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive md:text-sm',
      className,
    )}
    {...props}
  />
);

export { Input };
