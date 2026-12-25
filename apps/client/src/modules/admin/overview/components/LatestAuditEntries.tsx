import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { ChevronRightIcon } from 'lucide-react';
import { getListAuditEntriesQueryOptions } from '@/libs/api/generated/admin/admin';
import { AdminActorCell } from '@/modules/admin/shared/components/AdminActorCell';
import { AdminTargetCell } from '@/modules/admin/shared/components/AdminTargetCell';
import { resources } from '@/resources';
import { SkeletonList } from '@/shared/components/SkeletonList';
import { formatLongRelativeTime } from '@/shared/utils/format/relativeTime';
import { useNow } from '@/shared/hooks/useNow';

const text = resources.admin.overview;
const { latestColumns: columns } = text;
const LATEST = 5;

export const LatestAuditEntries = () => {
  const { data, isPending, isError } = useQuery(
    getListAuditEntriesQueryOptions({ limit: LATEST, order: 'desc' }),
  );
  const now = useNow();

  return (
    <section className="px-4 pt-5 pb-6 sm:px-6">
      <div className="flex items-center justify-between text-sm">
        <h2 className="text-base font-medium">{text.latest}</h2>
        <Link
          to="/admin/audit"
          className="inline-flex max-sm:min-h-11 items-center gap-1 text-muted-foreground hover:text-foreground"
        >
          {text.viewAll}
          <ChevronRightIcon className="size-3" />
        </Link>
      </div>
      {isPending && (
        <output aria-label={text.latestLoading} className="flex flex-col">
          <SkeletonList count={LATEST} className="my-2.5 h-4" />
        </output>
      )}
      {isError && <p className="py-2 text-base text-muted-foreground">{text.latestFailed}</p>}
      {data?.entries.length === 0 && (
        <p className="py-2 text-base text-muted-foreground">{text.latestEmpty}</p>
      )}
      {data && data.entries.length > 0 && (
        <table className="w-full table-fixed text-left text-sm text-foreground-secondary">
          <thead className="text-muted-foreground">
            <tr className="h-8">
              <th scope="col" className="w-[38%] font-normal sm:w-[19%]">
                {columns.action}
              </th>
              <th scope="col" className="w-[19%] font-normal max-sm:hidden">
                {columns.actor}
              </th>
              <th scope="col" className="font-normal">
                {columns.target}
              </th>
              <th scope="col" className="w-[28%] text-right font-normal sm:w-[14%]">
                {columns.when}
              </th>
            </tr>
          </thead>
          <tbody>
            {data.entries.map((entry) => (
              <tr key={entry.id} className="h-[37px] border-t border-border max-sm:h-13">
                <td className="truncate pr-3 font-medium text-foreground">
                  {entry.action}
                  {/* A phone has no room for the Actor column, and these rows open no detail. */}
                  <span className="block truncate font-normal text-muted-foreground sm:hidden">
                    <AdminActorCell entry={entry} />
                  </span>
                </td>
                <td className="truncate pr-3 max-sm:hidden">
                  <AdminActorCell entry={entry} />
                </td>
                <td className="truncate pr-3">
                  <AdminTargetCell entry={entry} />
                </td>
                <td className="truncate text-right text-muted-foreground tabular-nums">
                  {formatLongRelativeTime(entry.createdAt, now)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
};
