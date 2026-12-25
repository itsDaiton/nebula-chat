import type { EffortSliderProps } from '@/modules/chat/types/types';
import { resources } from '@/resources';
import { Slider, SliderRange, SliderThumb, SliderTrack } from '@/shared/components/ui/slider';
import { cn } from '@/shared/utils/cn';

/** One stop per level the Model declares; a level that is not open is drawn, but the thumb stops short of it. */
export const EffortSlider = ({
  levels,
  openLevels,
  level,
  onLevelChange,
  describedBy,
}: EffortSliderProps) => {
  const last = levels.length - 1;
  const lastOpen = openLevels.length - 1;
  const at = levels.indexOf(level);
  const left = (index: number) => ({ left: `${(index / last) * 100}%` });

  const moveTo = (index: number) => {
    const next = levels[Math.min(index, lastOpen)];
    // Pushing against a closed level is no choice, so an unset effort stays unset.
    if (next && next !== level) onLevelChange(next);
  };

  return (
    <div className="pr-6 pl-4">
      <Slider value={at} onValueChange={moveTo} max={last} largeStep={1}>
        <SliderTrack>
          <span
            className="absolute inset-y-0 left-0 rounded-full bg-border-strong"
            style={{ width: `${(lastOpen / last) * 100}%` }}
          />
          <SliderRange />
          {levels.map((name, index) => (
            <span
              key={name}
              className={cn(
                'absolute top-0 size-1 -translate-x-1/2 rounded-full bg-muted-foreground',
                index <= at && 'bg-popover',
                index > lastOpen && 'bg-faint',
              )}
              style={left(index)}
            />
          ))}
          <SliderThumb
            aria-label={resources.parameters.effort}
            aria-describedby={describedBy}
            getAriaValueText={(_formatted, index) => levels[index] ?? level}
          />
        </SliderTrack>
      </Slider>
      <div aria-hidden="true" className="relative mt-1.5 h-4.5 text-xs text-muted-foreground">
        {levels.map((name, index) => (
          <span
            key={name}
            className={cn(
              'absolute -translate-x-1/2',
              index === at && 'font-medium text-foreground',
              index > lastOpen && 'text-faint',
            )}
            style={left(index)}
          >
            {name}
          </span>
        ))}
      </div>
    </div>
  );
};
