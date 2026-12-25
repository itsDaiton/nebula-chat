import { ChevronDownIcon, GaugeIcon } from 'lucide-react';
import { ParametersPanel } from '@/modules/chat/components/ParametersPanel';
import { useEffortScale } from '@/modules/chat/hooks/useEffortScale';
import { useModel } from '@/modules/chat/hooks/useModel';
import { resources } from '@/resources';
import { Button } from '@/shared/components/ui/button';
import { IconButton } from '@/shared/components/ui/icon-button';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/components/ui/popover';
import { Sheet, SheetContent, SheetHandle, SheetTrigger } from '@/shared/components/ui/sheet';
import { useIsDesktop } from '@/shared/hooks/useIsDesktop';
import { effortLabel } from '@/shared/utils/effortLabel';

const { parameters: text } = resources;

/** Beside the Model picker: the effort the next Direct reply is asked for. Nothing where there is none to choose. */
export const ParametersChip = () => {
  const isDesktop = useIsDesktop();
  const { parameters } = useModel();
  const offered = useEffortScale();
  if (!offered) return null;

  const label = effortLabel(parameters.effort, offered.scale.defaultLevel);
  const panel = <ParametersPanel {...offered} />;

  if (!isDesktop) {
    return (
      <Sheet>
        <SheetTrigger
          render={
            <IconButton
              label={text.chip(label)}
              type="button"
              variant="ghost"
              size="icon-sm"
              className="rounded-full text-foreground-secondary"
            >
              <GaugeIcon />
            </IconButton>
          }
        />
        <SheetContent
          side="bottom"
          showCloseButton={false}
          aria-label={text.title}
          className="max-h-[80vh]! gap-0"
        >
          <SheetHandle />
          <div className="overflow-y-auto px-4.5 pt-3 pb-4.5">{panel}</div>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={text.chip(label)}
            className="group h-7 gap-1.5 rounded-full px-2.5 text-sm text-foreground-secondary aria-expanded:bg-border-strong aria-expanded:text-foreground"
          />
        }
      >
        <GaugeIcon className="size-3.5" />
        {label}
        <ChevronDownIcon className="size-3.5 transition-transform group-aria-expanded:rotate-180" />
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="end"
        sideOffset={8}
        aria-label={text.title}
        className="w-87 max-w-[calc(100vw-2rem)] p-3.5"
      >
        {panel}
      </PopoverContent>
    </Popover>
  );
};
