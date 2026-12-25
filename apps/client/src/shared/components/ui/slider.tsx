import { Slider as SliderPrimitive } from '@base-ui/react/slider';
import { cn } from '@/shared/utils/cn';

// One thumb, so its value is a number and never a range.
const Slider = ({ className, children, ...props }: SliderPrimitive.Root.Props<number>) => (
  <SliderPrimitive.Root data-slot="slider" className={cn('w-full', className)} {...props}>
    <SliderPrimitive.Control
      data-slot="slider-control"
      // On a phone the touch area grows past the track without moving what is around it.
      className="relative flex w-full touch-none items-center py-2 select-none data-disabled:opacity-50 max-sm:before:absolute max-sm:before:inset-x-0 max-sm:before:-inset-y-3"
    >
      {children}
    </SliderPrimitive.Control>
  </SliderPrimitive.Root>
);

const SliderTrack = ({ className, ...props }: SliderPrimitive.Track.Props) => (
  <SliderPrimitive.Track
    data-slot="slider-track"
    className={cn('relative h-1 w-full rounded-full bg-border', className)}
    {...props}
  />
);

const SliderRange = ({ className, ...props }: SliderPrimitive.Indicator.Props) => (
  <SliderPrimitive.Indicator
    data-slot="slider-range"
    className={cn('h-full rounded-full bg-foreground-secondary', className)}
    {...props}
  />
);

const SliderThumb = ({ className, ...props }: SliderPrimitive.Thumb.Props) => (
  <SliderPrimitive.Thumb
    data-slot="slider-thumb"
    className={cn(
      'size-4.5 rounded-full bg-foreground ring-4 ring-popover select-none has-focus-visible:focus-outline dark:bg-foreground-secondary',
      className,
    )}
    {...props}
  />
);

export { Slider, SliderTrack, SliderRange, SliderThumb };
