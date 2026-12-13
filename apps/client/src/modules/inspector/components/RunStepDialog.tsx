import { FullContentDialog } from '@/modules/inspector/components/FullContentDialog';
import { StepIo } from '@/modules/inspector/components/StepIo';
import type { StepProps } from '@/modules/inspector/types/types';
import { stepLabel } from '@/modules/runs/utils/stepLabel';
import { resources } from '@/resources';

const { step: text } = resources.inspector.run;

/** The button under a Step's summary, and the dialog holding its whole input and output. */
export const RunStepDialog = ({ step }: StepProps) => {
  const { name, phase, turn, input, output, error } = step;

  return (
    <FullContentDialog
      trigger={text.showFull}
      triggerClassName="self-start"
      title={
        <>
          {stepLabel(name)} <span className="font-mono text-xs text-faint">{name}</span>
        </>
      }
      description={text.dialogDescription(phase, turn)}
    >
      <StepIo label={text.input} value={input} />
      {error ? (
        <StepIo label={text.error} value={error} />
      ) : (
        <StepIo label={text.output} value={output ?? text.noOutput} />
      )}
    </FullContentDialog>
  );
};
