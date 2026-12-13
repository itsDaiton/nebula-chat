import type { ClippedPreviewProps } from '@/modules/inspector/types/types';

/** A short look at longer text, faded at the bottom where it is cut. */
export const ClippedPreview = ({ children }: ClippedPreviewProps) => (
  <div className="relative max-h-[92px] overflow-hidden rounded-lg border border-border bg-raised px-2.5 py-2 font-mono text-[11px] leading-[1.55] after:absolute after:inset-x-0 after:bottom-0 after:h-[26px] after:bg-linear-to-b after:from-transparent after:to-raised">
    {children}
  </div>
);
