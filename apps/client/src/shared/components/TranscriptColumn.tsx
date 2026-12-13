import type { ComponentProps } from 'react';
import { cn } from '@/shared/utils/cn';

/** The centred column a transcript and its composer share, at the width the Appearance setting picks. */
export const TranscriptColumn = ({ className, ...props }: ComponentProps<'div'>) => (
  <div
    className={cn('mx-auto w-full max-w-(--transcript-width) px-3 sm:px-7', className)}
    {...props}
  />
);
