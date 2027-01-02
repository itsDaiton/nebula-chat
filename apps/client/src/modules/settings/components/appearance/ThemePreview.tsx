import { PreviewHalf } from '@/modules/settings/components/appearance/PreviewHalf';
import type { ThemePreviewProps } from '@/modules/settings/types/types';

/** The theme in miniature; System is split, light beside dark. */
export const ThemePreview = ({ mode }: ThemePreviewProps) => (
  <span aria-hidden className="flex h-14 gap-1">
    {mode !== 'dark' && <PreviewHalf dark={false} />}
    {mode !== 'light' && <PreviewHalf dark />}
  </span>
);
