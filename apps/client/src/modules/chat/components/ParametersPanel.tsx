import { GaugeIcon } from 'lucide-react';
import { useId } from 'react';
import { EffortSlider } from '@/modules/chat/components/EffortSlider';
import { LockedEffortNote } from '@/modules/chat/components/LockedEffortNote';
import { useModel } from '@/modules/chat/hooks/useModel';
import type { ParametersPanelProps } from '@/modules/chat/types/types';
import { resources } from '@/resources';
import { ProviderLogo } from '@/shared/components/ProviderLogo';
import { Button } from '@/shared/components/ui/button';
import { effortLabel } from '@/shared/utils/effortLabel';

const { parameters: text } = resources;

/** The Parameters the next Direct reply is asked for: the chip's popover, and its sheet on a phone. */
export const ParametersPanel = ({ model, scale }: ParametersPanelProps) => {
  const { parameters, setParameters } = useModel();
  const noteId = useId();
  const { levels, openLevels, defaultLevel } = scale;
  const isCapped = openLevels.length < levels.length;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2 text-base font-medium">
        <GaugeIcon aria-hidden="true" className="size-[15px] shrink-0" />
        {text.title}
        <span className="ml-auto flex min-w-0 items-center gap-1.5 text-xs font-normal text-muted-foreground">
          <ProviderLogo provider={model.provider} className="size-3 shrink-0" />
          <span className="truncate">{model.label}</span>
        </span>
      </div>
      <div>
        <div className="mb-2 flex items-baseline justify-between gap-3 text-sm">
          <span>{text.effort}</span>
          <span className="text-xs text-muted-foreground">
            {effortLabel(parameters.effort, defaultLevel)}
          </span>
        </div>
        <EffortSlider
          levels={levels}
          openLevels={openLevels}
          level={parameters.effort ?? defaultLevel}
          onLevelChange={(effort) => setParameters({ ...parameters, effort })}
          describedBy={isCapped ? noteId : undefined}
        />
        {isCapped && <LockedEffortNote id={noteId} />}
      </div>
      <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
        <span>{text.saved}</span>
        <Button
          type="button"
          variant="link"
          onClick={() => setParameters({})}
          className="h-auto p-0 text-xs font-normal text-foreground-secondary underline decoration-border-strong underline-offset-3 hover:text-foreground"
        >
          {text.reset}
        </Button>
      </div>
    </div>
  );
};
