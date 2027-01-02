import { InspectorRow } from '@/modules/inspector/components/InspectorRow';
import { InspectorSection } from '@/modules/inspector/components/InspectorSection';
import type { SessionActivityProps } from '@/modules/inspector/types/types';
import { resources } from '@/resources';
import { useNow } from '@/shared/hooks/useNow';
import { orDash } from '@/shared/utils/format/dash';
import { formatDateTime } from '@/shared/utils/format/date';
import { formatRelativeTime } from '@/shared/utils/format/relativeTime';

const { session: text } = resources.inspector;

/** How many Messages the Session holds, when it started and when its newest one came. */
export const SessionActivity = ({ session, messages }: SessionActivityProps) => {
  const now = useNow();

  return (
    <InspectorSection label={text.session}>
      <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-2.5 text-sm">
        <InspectorRow label={text.messages} value={orDash(messages?.length)} />
        <InspectorRow label={text.created} value={formatDateTime(session.createdAt)} />
        <InspectorRow
          label={text.lastActivity}
          value={orDash(messages && (messages.at(-1)?.createdAt ?? session.createdAt), (at) =>
            formatRelativeTime(at, now),
          )}
        />
      </dl>
    </InspectorSection>
  );
};
