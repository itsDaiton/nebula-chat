import { ThemePreviewHalf } from '@/modules/settings/components/ThemePreviewHalf';
import type { ThemePreviewProps } from '@/modules/settings/types/types';

/** The theme in miniature; System is split, light beside dark. */
export const ThemePreview = ({ mode }: ThemePreviewProps) => (
  <span aria-hidden className="flex h-[66px] gap-[5px] border-b border-border p-2">
    {mode !== 'dark' && <ThemePreviewHalf dark={false} />}
    {mode !== 'light' && <ThemePreviewHalf dark />}
  </span>
);
