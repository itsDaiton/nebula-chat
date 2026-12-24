import type * as React from 'react';
import { cn } from '@/shared/utils/cn';

const Textarea = ({ className, ...props }: React.ComponentProps<'textarea'>) => (
  <textarea
    data-slot="textarea"
    className={cn(
      'flex field-sizing-content min-h-16 w-full rounded-md px-2.5 py-2 border border-transparent bg-raised text-lg transition-colors placeholder:text-faint hover:border-border-strong disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive md:text-sm',
      className,
    )}
    {...props}
  />
);

export { Textarea };
