import { cn } from '@/shared/utils/cn';

const Kbd = ({ className, ...props }: React.ComponentProps<'kbd'>) => (
  <kbd
    data-slot="kbd"
    className={cn(
      "pointer-events-none inline-flex h-[18px] w-fit min-w-[18px] items-center justify-center gap-1 rounded-sm border border-border-strong bg-raised px-1 font-mono text-2xs font-medium text-muted-foreground select-none [&_svg:not([class*='size-'])]:size-3",
      className,
    )}
    {...props}
  />
);

const KbdGroup = ({ className, ...props }: React.ComponentProps<'div'>) => (
  <kbd
    data-slot="kbd-group"
    className={cn('inline-flex items-center gap-1', className)}
    {...props}
  />
);

export { Kbd, KbdGroup };
