import { AdminFacts } from '@/modules/admin/shared/components/AdminFacts';
import { AdminLastActive } from '@/modules/admin/shared/components/AdminLastActive';
import type { SessionFactsProps } from '@/modules/admin/sessions/types/types';
import { resources } from '@/resources';
import { ProviderLogo } from '@/shared/components/ProviderLogo';
import { findModel, useModelCatalog } from '@/shared/hooks/useModelCatalog';
import { formatDateTime } from '@/shared/utils/format/date';
import { formatCount } from '@/shared/utils/format/number';

const { panel: text, yes, no } = resources.admin.sessions;

export const SessionFacts = ({ session }: SessionFactsProps) => {
  const { models } = useModelCatalog();
  const provider = findModel(models, session.model)?.provider;

  return (
    <section aria-label={text.session}>
      <h3 className="mb-2.5 text-xs font-medium text-muted-foreground">{text.session}</h3>
      <AdminFacts
        facts={[
          [text.title, session.title],
          [
            text.model,
            <span key="model" className="inline-flex items-center gap-1.5">
              {provider && <ProviderLogo provider={provider} className="size-3" />}
              {session.model}
            </span>,
          ],
          [text.messages, formatCount(session.messageCount)],
          [text.created, formatDateTime(session.createdAt)],
          [text.lastActivity, <AdminLastActive key="last" at={session.updatedAt} long />],
          [text.archived, session.archived ? yes : no],
        ]}
      />
    </section>
  );
};
