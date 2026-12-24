import type { ThemePreviewHalfProps } from '@/modules/settings/types/types';
import { cn } from '@/shared/utils/cn';

/** The canvas with the left panel and the raised sheet on it, in one theme whatever the app's own is. */
export const ThemePreviewHalf = ({ dark }: ThemePreviewHalfProps) => {
  const surface = cn('rounded-sm', dark ? 'bg-neutral-900' : 'bg-neutral-200/60');

  return (
    <span
      className={cn(
        'flex flex-1 gap-1 rounded-sm border p-1.5',
        dark ? 'border-neutral-900 bg-neutral-950' : 'border-neutral-200 bg-white',
      )}
    >
      <span className={cn('w-[30%]', surface)} />
      <span className={cn('flex-1', surface)} />
    </span>
  );
};
