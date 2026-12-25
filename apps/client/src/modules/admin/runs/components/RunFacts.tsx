import { useQuery } from '@tanstack/react-query';
import { Link, useSearch } from '@tanstack/react-router';
import type { RunFactsProps } from '@/modules/admin/runs/types/types';
import { runQueryOptions } from '@/modules/admin/runs/utils/runQueryOptions';
import { AdminFacts } from '@/modules/admin/shared/components/AdminFacts';
import { AdminOwnerLink } from '@/modules/admin/shared/components/AdminOwnerLink';
import { useRun } from '@/modules/runs/hooks/useRun';
import { resources } from '@/resources';
import { orDash } from '@/shared/utils/format/dash';
import { formatUsd } from '@/shared/utils/format/money';
import { formatCount } from '@/shared/utils/format/number';

const { columns: text } = resources.admin.runs;
const link = 'block truncate max-sm:leading-11';

/** What the Run view leaves out: whose Run it is, its Session and cost from the table's page, and its Step count. */
export const RunFacts = ({ runId }: RunFactsProps) => {
  // Not strict: the panel can outlive its route for a render while the dashboard navigates away.
  const search = useSearch({ from: '/_app/admin/runs', shouldThrow: false });
  const { data } = useQuery({ ...runQueryOptions(search ?? {}), enabled: Boolean(search) });
  // The same audited read RunView makes, so a Run that is not on the table's page still states its Steps.
  const { data: run } = useRun(runId, { audited: true });
  const row = data?.rows.find(({ id }) => id === runId);

  const facts: [string, React.ReactNode][] = [];
  if (row) {
    facts.push(
      [text.owner, <AdminOwnerLink key="owner" owner={row.owner} className={link} />],
      [
        text.session,
        <Link
          key="session"
          to="/admin/sessions/$sessionId"
          params={{ sessionId: row.session.id }}
          title={row.session.title}
          className={`${link} rounded-sm hover:text-foreground hover:underline`}
        >
          {row.session.title}
        </Link>,
      ],
      [text.cost, orDash(row.costUsd, formatUsd)],
    );
  }
  if (run) facts.push([text.steps, formatCount(run.steps.length)]);
  if (facts.length === 0) return null;

  return (
    <div className="px-3.5 pt-3.5 pb-2">
      <AdminFacts facts={facts} />
    </div>
  );
};
