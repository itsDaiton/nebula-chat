import { Facts } from '@/modules/admin/shared/components/page/Facts';
import { ActorCell } from '@/modules/admin/shared/components/table/ActorCell';
import { TargetCell } from '@/modules/admin/shared/components/table/TargetCell';
import type { AuditDetailProps } from '@/modules/admin/audit/types/types';
import { auditDetailText } from '@/modules/admin/audit/utils/auditDetailText';
import { formatTimestampFull } from '@/shared/utils/format/date';
import { resources } from '@/resources';

const { detail: text } = resources.admin.audit;

/** One Audit entry in the right panel: who did what to which record, and each field of the entry's detail. */
export const AuditDetail = ({ entry }: AuditDetailProps) => {
  const facts: [string, React.ReactNode][] = [
    [text.when, formatTimestampFull(entry.createdAt)],
    [text.actor, <ActorCell key="actor" entry={entry} />],
    [text.target, <TargetCell key="target" entry={entry} />],
    [text.entry, entry.id],
  ];
  const fields = Object.entries(entry.detail);

  return (
    <div className="flex flex-col gap-[22px]">
      <Facts facts={facts} />
      <section aria-label={text.detail}>
        <h3 className="mb-2.5 text-xs font-medium text-muted-foreground">{text.detail}</h3>
        {fields.length > 0 ? (
          <dl className="grid gap-2.5 rounded-lg bg-hover px-3.5 py-3 font-mono text-xs leading-normal wrap-anywhere">
            {fields.map(([name, value]) => (
              <div key={name}>
                <dt className="text-muted-foreground">{name}</dt>
                <dd className="whitespace-pre-wrap">{auditDetailText(value)}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="text-sm text-muted-foreground">{text.none}</p>
        )}
      </section>
    </div>
  );
};
