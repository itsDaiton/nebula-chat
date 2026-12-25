import { cn } from '@/shared/utils/cn';

/** The look both kinds of toolbar chip share: filled while it holds a value, quieter when it is an opt-in. */
export const chipChrome = (active: boolean, dashed = false) =>
  cn(
    'inline-flex h-7 shrink-0 items-center rounded-md bg-raised text-sm whitespace-nowrap transition-colors hover:bg-border-strong max-sm:min-h-11 text-foreground-secondary',
    active && 'bg-primary text-primary-foreground hover:bg-primary-hover [&_svg]:text-current',
    dashed && !active && 'text-muted-foreground',
  );
