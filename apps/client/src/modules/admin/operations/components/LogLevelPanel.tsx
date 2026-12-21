import { InfoIcon, XIcon } from 'lucide-react';
import { LogLevelChoiceField } from '@/modules/admin/operations/components/LogLevelChoiceField';
import { useLogLevelChange } from '@/modules/admin/operations/hooks/useLogLevelChange';
import { useLogLevelFormStore } from '@/modules/admin/operations/stores/useLogLevelFormStore';
import type { LogLevelFormState, LogLevelPanelProps } from '@/modules/admin/operations/types/types';
import {
  LOG_LEVEL_CHOICES,
  LOG_LEVEL_SERVICES,
  LOG_LEVEL_TARGETS,
  LOG_LEVEL_TTLS,
  componentOf,
} from '@/modules/admin/operations/utils/logLevels';
import { Notice } from '@/shared/components/Notice';
import { resources } from '@/resources';
import { useOnUnmount } from '@/shared/hooks/useOnUnmount';
import { Button } from '@/shared/components/ui/button';
import { IconButton } from '@/shared/components/ui/icon-button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select';
import { formatWait, formatWaitWords } from '@/shared/utils/format/duration';

const { panel: text, services } = resources.admin.operations;

const serviceOptions = LOG_LEVEL_SERVICES.map((value) => ({ value, label: services[value] }));
const levelOptions = LOG_LEVEL_CHOICES.map((value) => ({ value, label: value }));
const ttlOptions = LOG_LEVEL_TTLS.map((value) => ({ value, label: formatWait(value * 1000) }));

/** The Operations page's right panel: changes one service's root or component level for a while. */
export const LogLevelPanel = ({ onClose }: LogLevelPanelProps) => {
  const { service, target, level, ttlSeconds, choose, reset } = useLogLevelFormStore();
  const apply = useLogLevelChange();
  // The choices belong to this visit: leaving the page starts the next one from the defaults.
  const resetOnLeave = useOnUnmount(reset);

  // A new choice clears the last result, so "Sent to" never describes a different change.
  const change: LogLevelFormState['choose'] = (patch) => {
    apply.reset();
    choose(patch);
  };

  return (
    <div ref={resetOnLeave} className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto p-3.5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">{text.title}</h2>
        <IconButton variant="ghost" size="icon" label={text.close} onClick={onClose}>
          <XIcon />
        </IconButton>
      </div>
      <LogLevelChoiceField
        label={text.service}
        value={service}
        options={serviceOptions}
        onChange={(next) => change({ service: next })}
      />
      <div className="flex flex-col gap-2">
        <span id="log-level-target" className="text-[13px] font-medium">
          {text.target}
        </span>
        <Select value={target} onValueChange={(next) => next && change({ target: next })}>
          <SelectTrigger aria-labelledby="log-level-target" className="h-9 w-full font-mono">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {LOG_LEVEL_TARGETS.map((option) => (
              <SelectItem key={option} value={option} className="font-mono">
                {option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <LogLevelChoiceField
        label={text.level}
        value={level}
        options={levelOptions}
        onChange={(next) => change({ level: next })}
      />
      <LogLevelChoiceField
        label={text.ttl}
        value={ttlSeconds}
        options={ttlOptions}
        onChange={(next) => change({ ttlSeconds: next })}
      />
      <Notice icon={InfoIcon}>{text.notice(service, formatWaitWords(ttlSeconds))}</Notice>
      <Button
        size="lg"
        loading={apply.isPending}
        onClick={() =>
          apply.mutate({ data: { service, ...componentOf(target), level, ttlSeconds } })
        }
      >
        {apply.isPending ? text.applying : text.apply(services[service])}
      </Button>
      {apply.data && (
        <output className="text-[12.5px] text-muted-foreground">
          {text.sent(apply.data.receivers)}
        </output>
      )}
    </div>
  );
};
