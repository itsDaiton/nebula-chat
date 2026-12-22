import { AdminFacts } from '@/modules/admin/shared/components/AdminFacts';
import { AdminActorCell } from '@/modules/admin/shared/components/AdminActorCell';
import { AdminTargetCell } from '@/modules/admin/shared/components/AdminTargetCell';
import type { AuditDetailProps } from '@/modules/admin/audit/types/types';
import { formatTimestampFull } from '@/shared/utils/format/date';
import { resources } from '@/resources';

const { detail: text } = resources.admin.audit;

/** One Audit entry in the right panel: who did what to which record, and the entry's detail JSON. */
export const AuditDetail = ({ entry }: AuditDetailProps) => {
  const facts: [string, React.ReactNode][] = [
    [text.when, formatTimestampFull(entry.createdAt)],
    [text.actor, <AdminActorCell key="actor" entry={entry} />],
    [text.target, <AdminTargetCell key="target" entry={entry} />],
    [text.entry, entry.id],
  ];

  return (
    <div className="flex flex-col gap-4">
      <AdminFacts facts={facts} />
      <section aria-label={text.detail}>
        <h3 className="mb-2 text-[12.5px] text-muted-foreground">{text.detail}</h3>
        <pre className="rounded-lg border border-border bg-raised p-3 font-mono text-[11.5px] leading-relaxed break-words whitespace-pre-wrap">
          {Object.keys(entry.detail).length > 0 ? JSON.stringify(entry.detail, null, 2) : text.none}
        </pre>
      </section>
    </div>
  );
};
