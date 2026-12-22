import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { ChevronRightIcon } from 'lucide-react';
import { getListAuditEntriesQueryOptions } from '@/libs/api/generated/admin/admin';
import { AdminActorCell } from '@/modules/admin/shared/components/AdminActorCell';
import { AdminTargetCell } from '@/modules/admin/shared/components/AdminTargetCell';
import { resources } from '@/resources';
import { SkeletonList } from '@/shared/components/SkeletonList';
import { formatRelativeTime } from '@/shared/utils/format/relativeTime';
import { useNow } from '@/shared/hooks/useNow';

const text = resources.admin.overview;
const LATEST = 5;

export const LatestAuditEntries = () => {
  const { data, isPending, isError } = useQuery(
    getListAuditEntriesQueryOptions({ limit: LATEST, order: 'desc' }),
  );
  const now = useNow();

  return (
    <section className="pt-5.5">
      <div className="flex items-center justify-between px-5 pb-2 text-[12.5px]">
        <h2>{text.latest}</h2>
        <Link
          to="/admin/audit"
          className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
        >
          {text.viewAll}
          <ChevronRightIcon className="size-3" />
        </Link>
      </div>
      {isPending && (
        <output aria-label={text.latestLoading} className="flex flex-col">
          <SkeletonList count={LATEST} className="mx-5 my-3 h-5" />
        </output>
      )}
      {isError && <p className="px-5 text-sm text-muted-foreground">{text.latestFailed}</p>}
      {data && data.entries.length === 0 && (
        <p className="px-5 text-sm text-muted-foreground">{text.latestEmpty}</p>
      )}
      {data && data.entries.length > 0 && (
        <table className="w-full text-[13px]">
          <tbody>
            {data.entries.map((entry) => (
              <tr key={entry.id} className="border-b border-border">
                <td className="w-16 px-5 py-3 font-mono text-[11.5px] text-faint">
                  {formatRelativeTime(entry.createdAt, now)}
                </td>
                <td className="px-2 py-3">
                  <AdminActorCell entry={entry} />
                </td>
                <td className="px-2 py-3 font-mono text-[11.5px]">{entry.action}</td>
                <td className="max-w-96 truncate px-2 py-3">
                  <AdminTargetCell entry={entry} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
};
