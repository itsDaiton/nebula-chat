import { ThemePreviewHalf } from '@/modules/settings/components/ThemePreviewHalf';
import type { ThemePreviewProps } from '@/modules/settings/types/types';

/** The theme in miniature; System is split, light beside dark. */
export const ThemePreview = ({ mode }: ThemePreviewProps) => (
  <span aria-hidden className="flex h-14 gap-1">
    {mode !== 'dark' && <ThemePreviewHalf dark={false} />}
    {mode !== 'light' && <ThemePreviewHalf dark />}
  </span>
);
