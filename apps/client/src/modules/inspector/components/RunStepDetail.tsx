import { findModel, useModelCatalog } from '@/shared/hooks/useModelCatalog';
import { ClippedPreview } from '@/modules/inspector/components/ClippedPreview';
import { InspectorRow } from '@/modules/inspector/components/InspectorRow';
import { RunStepDialog } from '@/modules/inspector/components/RunStepDialog';
import type { StepProps } from '@/modules/inspector/types/types';
import { runDurationMs } from '@/modules/runs/utils/runDuration';
import { formatDuration } from '@/shared/utils/format/duration';
import { formatJson } from '@/modules/inspector/utils/formatJson';
import { stepModel } from '@/modules/inspector/utils/stepModel';
import { resources } from '@/resources';
import { ProviderLogo } from '@/shared/components/ProviderLogo';
import { formatTokens } from '@/shared/utils/format/tokens';

const {
  run,
  run: { step: text },
} = resources.inspector;

/** A Step's facts and a clipped look at its input; the whole input and output open in a dialog. */
export const RunStepDetail = ({ step }: StepProps) => {
  const { models } = useModelCatalog();
  const { name, phase, turn, tokens, attempt, error, input } = step;
  const model = stepModel(input);
  const provider = findModel(models, model)?.provider;
  const duration = runDurationMs(step);

  return (
    <div className="mt-0.5 mb-1.5 flex flex-col gap-2 rounded-[10px] border border-border bg-panel p-2.5">
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-xs">
        {model && (
          <InspectorRow
            label={text.model}
            value={
              <>
                {provider && <ProviderLogo provider={provider} className="size-[11px]" />}
                <span className="truncate">{model}</span>
              </>
            }
          />
        )}
        <InspectorRow label={phase === 'tool' ? text.tool : text.agent} value={name} />
        <InspectorRow label={text.phase} value={phase} />
        {turn > 0 && <InspectorRow label={text.turn} value={String(turn)} />}
        {tokens !== null && (
          <InspectorRow label={text.tokens} value={run.tokens(formatTokens(tokens))} />
        )}
        {duration !== null && (
          <InspectorRow label={text.duration} value={formatDuration(duration)} />
        )}
        {attempt > 1 && <InspectorRow label={text.attempt} value={String(attempt)} />}
        {error && <InspectorRow label={text.error} value={error.error} tone="destructive" />}
      </dl>
      {error && <p className="text-xs text-foreground-secondary">{error.message}</p>}
      <p className="text-[11.5px] font-medium text-muted-foreground">{text.input}</p>
      <ClippedPreview>
        <pre className="break-words whitespace-pre-wrap text-foreground-secondary">
          {formatJson(input)}
        </pre>
      </ClippedPreview>
      <RunStepDialog step={step} />
    </div>
  );
};
