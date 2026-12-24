import { ClippedPreview } from '@/modules/inspector/components/ClippedPreview';
import { InspectorRow } from '@/modules/inspector/components/InspectorRow';
import { RunStepDialog } from '@/modules/inspector/components/RunStepDialog';
import { StepModelName } from '@/modules/inspector/components/StepModelName';
import type { StepProps } from '@/modules/inspector/types/types';
import { runDurationMs } from '@/modules/runs/utils/runDuration';
import { formatDuration } from '@/shared/utils/format/duration';
import { inputPreview } from '@/modules/inspector/utils/inputPreview';
import { stepModel } from '@/modules/inspector/utils/stepModel';
import { resources } from '@/resources';
import { formatTokens } from '@/shared/utils/format/tokens';

const {
  run,
  run: { step: text },
} = resources.inspector;

/** What a Step's own line leaves out, with a clipped look at its input; the whole input and output open in a dialog. */
export const RunStepDetail = ({ step }: StepProps) => {
  const { tokens, attempt, error, input } = step;
  const model = stepModel(input);
  // A failed Step's line says so in place of its time, so the time is told here.
  const failedAfter = error ? runDurationMs(step) : null;

  return (
    <div className="mt-1 mb-1.5 flex flex-col gap-3 rounded-lg bg-hover p-3.5">
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-sm">
        {model && <InspectorRow label={text.model} value={<StepModelName model={model} />} />}
        {tokens !== null && (
          <InspectorRow label={text.tokens} value={run.tokens(formatTokens(tokens))} />
        )}
        {failedAfter !== null && (
          <InspectorRow label={text.duration} value={formatDuration(failedAfter)} />
        )}
        {attempt > 1 && <InspectorRow label={text.attempt} value={String(attempt)} />}
        {error && <InspectorRow label={text.error} value={error.error} tone="destructive" />}
      </dl>
      {error && <p className="text-sm text-foreground-secondary">{error.message}</p>}
      <ClippedPreview className="max-h-[54px]">
        <pre className="font-mono text-2xs leading-[1.55] break-words whitespace-pre-wrap">
          {inputPreview(input)}
        </pre>
      </ClippedPreview>
      <RunStepDialog step={step} />
    </div>
  );
};
