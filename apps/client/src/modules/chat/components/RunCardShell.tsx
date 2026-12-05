import type { ReactNode } from 'react';
import { resources } from '@/resources';
import { cn } from '@/shared/utils/cn';

/** The box a Run's progress sits in above its answer, whether open, collapsed or waiting. */
export const RunCardShell = ({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) => (
  <section
    aria-label={resources.chat.run.progress}
    className={cn('mb-4 rounded-xl border border-border bg-panel px-3 py-2.5', className)}
  >
    {children}
  </section>
);
