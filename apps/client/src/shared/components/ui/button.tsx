import { Button as ButtonPrimitive } from '@base-ui/react/button';
import { Loader2Icon } from 'lucide-react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/shared/utils/cn';

const NEUTRAL =
  'bg-secondary text-secondary-foreground hover:bg-raised-hover aria-expanded:bg-raised-hover';

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-md text-sm font-medium whitespace-nowrap transition-colors select-none active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 max-sm:min-h-11 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary-hover',
        outline: NEUTRAL,
        secondary: NEUTRAL,
        ghost:
          'hover:bg-hover hover:text-foreground aria-expanded:bg-hover aria-expanded:text-foreground',
        destructive: 'bg-destructive/10 text-destructive hover:bg-destructive/15',
        'destructive-solid': 'bg-destructive-solid text-white hover:brightness-90',
        link: 'text-foreground underline-offset-4 hover:underline max-sm:min-h-0',
      },
      size: {
        default:
          'h-8 gap-1.5 px-3 has-data-[icon=inline-end]:pr-2.5 has-data-[icon=inline-start]:pl-2.5',
        xs: "h-6 gap-1 rounded-sm px-2 text-xs has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-7 gap-1 rounded-sm px-2.5 has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5",
        lg: 'h-9 gap-1.5 px-3 has-data-[icon=inline-end]:pr-2.5 has-data-[icon=inline-start]:pl-2.5',
        icon: 'size-8 max-sm:min-w-11',
        'icon-xs': "size-6 rounded-sm max-sm:min-w-11 [&_svg:not([class*='size-'])]:size-3",
        'icon-sm': 'size-7 max-sm:min-w-11',
        'icon-lg': 'size-9 max-sm:min-w-11',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

type ButtonProps = ButtonPrimitive.Props &
  VariantProps<typeof buttonVariants> & {
    loading?: boolean;
  };

// While loading, the spinner stands in for a leading icon: hide the svg right after it.
const Button = ({
  className,
  variant = 'default',
  size = 'default',
  loading = false,
  disabled = false,
  children,
  ...props
}: ButtonProps) => (
  <ButtonPrimitive
    data-slot="button"
    className={cn(
      buttonVariants({ variant, size, className }),
      loading && 'disabled:opacity-100 [&>[data-slot=spinner]+svg]:hidden',
    )}
    disabled={disabled || loading}
    aria-busy={loading || undefined}
    {...props}
  >
    {loading && <Loader2Icon data-slot="spinner" className="animate-spin" />}
    {children}
  </ButtonPrimitive>
);

export { Button, buttonVariants };
