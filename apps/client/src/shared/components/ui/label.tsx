import type * as React from 'react';
import { cn } from '@/shared/utils/cn';

const Label = ({ className, htmlFor, children, ...props }: React.ComponentProps<'label'>) => (
  <label
    data-slot="label"
    htmlFor={htmlFor}
    className={cn(
      'flex items-center gap-2 text-base leading-none font-medium select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50',
      className,
    )}
    {...props}
  >
    {children}
  </label>
);

export { Label };
