import { RunProgressGroup } from '@/modules/chat/components/RunProgressGroup';
import { RunProgressStep } from '@/modules/chat/components/RunProgressStep';
import type { RunCardStepsProps } from '@/modules/chat/types/types';

/** An open card's Steps: grouped by turn once the Run has one, else a flat list. */
export const RunCardSteps = ({ steps, groups, hasTurns, isStreaming }: RunCardStepsProps) => {
  if (steps.length === 0) return null;

  return (
    <div className="mt-2 border-t border-border pt-1.5">
      {hasTurns ? (
        groups.map((group) => (
          <RunProgressGroup key={group.key} group={group} isStreaming={isStreaming} />
        ))
      ) : (
        <ul>
          {steps.map((step) => (
            <RunProgressStep key={step.id} step={step} isStreaming={isStreaming} />
          ))}
        </ul>
      )}
    </div>
  );
};
