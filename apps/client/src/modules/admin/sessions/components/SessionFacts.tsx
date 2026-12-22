import { AdminFacts } from '@/modules/admin/shared/components/AdminFacts';
import { AdminLastActive } from '@/modules/admin/shared/components/AdminLastActive';
import type { SessionFactsProps } from '@/modules/admin/sessions/types/types';
import { resources } from '@/resources';
import { formatDateTime } from '@/shared/utils/format/date';

const { panel: text, yes, no } = resources.admin.sessions;

export const SessionFacts = ({ session }: SessionFactsProps) => (
  <section aria-label={text.session}>
    <h3 className="mb-2 text-[11.5px] font-medium text-muted-foreground">{text.session}</h3>
    <AdminFacts
      facts={[
        [text.title, session.title],
        [text.model, session.model],
        [text.messages, session.messageCount],
        [text.created, formatDateTime(session.createdAt)],
        [text.lastActivity, <AdminLastActive key="last" at={session.updatedAt} long />],
        [text.archived, session.archived ? yes : no],
      ]}
    />
  </section>
);
