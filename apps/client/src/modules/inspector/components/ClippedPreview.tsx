import type { ClippedPreviewProps } from '@/modules/inspector/types/types';
import { cn } from '@/shared/utils/cn';

/** A short look at longer text, faded out at the bottom where it is cut. */
export const ClippedPreview = ({ className, children }: ClippedPreviewProps) => (
  <div
    className={cn(
      'max-h-[58px] overflow-hidden mask-[linear-gradient(#000_40%,transparent)] text-foreground-secondary',
      className,
    )}
  >
    {children}
  </div>
);
