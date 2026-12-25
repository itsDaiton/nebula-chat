import { useParams } from '@tanstack/react-router';
import { InspectorRow } from '@/modules/inspector/components/InspectorRow';
import { InspectorSection } from '@/modules/inspector/components/InspectorSection';
import { orDash } from '@/shared/utils/format/dash';
import { formatDateTime } from '@/shared/utils/format/date';
import { resources } from '@/resources';
import { useSessionDetail } from '@/shared/hooks/useSessionDetail';
import { useSessionMessages } from '@/shared/hooks/useSessionMessages';

const { session: text } = resources.inspector;

/** What the Run view says about its Session: the Model is per Agent there, so only when and how much. */
export const RunSessionFacts = () => {
  const { id } = useParams({ strict: false });
  const { data: session } = useSessionDetail(id);
  const { data: messages } = useSessionMessages(id);
  if (!session) return null;

  return (
    <div className="px-3.5 pt-2 pb-3.5">
      <InspectorSection label={text.session}>
        <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-2.5 text-sm">
          <InspectorRow label={text.messages} value={orDash(messages?.length)} />
          <InspectorRow label={text.created} value={formatDateTime(session.createdAt)} />
        </dl>
      </InspectorSection>
    </div>
  );
};
