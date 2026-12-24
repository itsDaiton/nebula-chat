import { ClippedPreview } from '@/modules/inspector/components/ClippedPreview';
import { InspectorSection } from '@/modules/inspector/components/InspectorSection';
import { RunBriefDialog } from '@/modules/inspector/components/RunBriefDialog';
import type { RunBriefProps } from '@/modules/inspector/types/types';
import { briefParts } from '@/modules/inspector/utils/briefParts';
import { resources } from '@/resources';

/** A clipped look at each Intake Agent's part of the Brief under its name; the whole Brief opens in a dialog. */
export const RunBrief = ({ brief }: RunBriefProps) => {
  const parts = briefParts(brief);
  return (
    <InspectorSection label={resources.inspector.run.brief}>
      <ClippedPreview className="text-sm leading-normal">
        <dl>
          {parts.map(({ agent, text }) => (
            <div key={agent}>
              <dt className="sr-only">{agent}</dt>
              <dd className="break-words whitespace-pre-wrap">{text}</dd>
            </div>
          ))}
        </dl>
      </ClippedPreview>
      <RunBriefDialog parts={parts} />
    </InspectorSection>
  );
};
