import { FullContentDialog } from '@/modules/inspector/components/FullContentDialog';
import { StepIo } from '@/modules/inspector/components/StepIo';
import type { RunBriefDialogProps } from '@/modules/inspector/types/types';
import { stepLabel } from '@/modules/runs/utils/stepLabel';
import { resources } from '@/resources';

const { run: text } = resources.inspector;

/** The button under the Brief's clipped look, and the dialog holding every Intake Agent's part in full. */
export const RunBriefDialog = ({ parts }: RunBriefDialogProps) => (
  <FullContentDialog
    trigger={text.briefShowFull}
    triggerClassName="mt-3"
    title={text.brief}
    description={text.briefDescription}
  >
    {parts.map(({ agent, text: part }) => (
      <StepIo key={agent} label={stepLabel(agent)} value={part} kind="prose" />
    ))}
  </FullContentDialog>
);
