import { FullContentDialog } from '@/modules/inspector/components/FullContentDialog';
import { StepIo } from '@/modules/inspector/components/run/StepIo';
import type { StepProps } from '@/modules/inspector/types/types';
import { stepLabel } from '@/modules/runs/utils/steps/label';
import { resources } from '@/resources';

const { step: text } = resources.inspector.run;

/** The button under a Step's summary, and the dialog holding its whole input and output. */
export const StepDialog = ({ step }: StepProps) => {
  const { name, phase, turn, input, output, error } = step;

  return (
    <FullContentDialog
      trigger={text.showFull}
      triggerClassName="self-start"
      title={
        <>
          {stepLabel(name)} <span className="text-muted-foreground">{name}</span>
        </>
      }
      description={text.dialogDescription(resources.runs.phases[phase], turn)}
    >
      <StepIo label={text.input} value={input} />
      {error ? (
        <StepIo
          label={text.error}
          value={text.errorLine(error.error, error.message)}
          kind="error"
        />
      ) : (
        <StepIo label={text.output} value={output ?? text.noOutput} />
      )}
    </FullContentDialog>
  );
};
