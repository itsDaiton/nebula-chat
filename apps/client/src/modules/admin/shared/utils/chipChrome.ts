import { cn } from '@/shared/utils/cn';

/** The look both kinds of toolbar chip share: filled while it holds a value, a quiet dashed outline when it is an opt-in. */
export const chipChrome = (active: boolean, dashed = false) =>
  cn(
    'inline-flex h-7 items-center rounded-lg border border-border-strong bg-panel text-[12.5px] whitespace-nowrap text-foreground-secondary',
    active && 'bg-hover text-foreground',
    dashed && !active && 'border-dashed text-muted-foreground',
  );
