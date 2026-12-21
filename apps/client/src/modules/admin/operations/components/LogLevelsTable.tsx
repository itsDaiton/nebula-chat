import { InfoIcon } from 'lucide-react';
import { LogLevelTableRow } from '@/modules/admin/operations/components/LogLevelTableRow';
import { OperationsTable } from '@/modules/admin/operations/components/OperationsTable';
import { useLogLevelFormStore } from '@/modules/admin/operations/stores/useLogLevelFormStore';
import type { LogLevelsTableProps } from '@/modules/admin/operations/types/types';
import { logLevelRowKey, logLevelRows } from '@/modules/admin/operations/utils/logLevels';
import { resources } from '@/resources';
import { SkeletonList } from '@/shared/components/SkeletonList';

const { logLevels: text, services: serviceLabels } = resources.admin.operations;
const columns = [
  ...(['service', 'target', 'level', 'reverts', 'setBy'] as const).map((key) => ({
    key,
    label: text.columns[key],
  })),
  { key: 'revert', label: <span className="sr-only">{text.revert}</span> },
];

/** Each service's root level and temporary changes; the row the panel is set to is marked. */
export const LogLevelsTable = ({ services }: LogLevelsTableProps) => {
  const selected = useLogLevelFormStore();
  const isPending = services.some(({ read }) => read.isPending);
  const isError = services.some(({ read }) => read.isError);

  return (
    <section aria-labelledby="log-levels-title" className="flex flex-col">
      <div className="flex flex-wrap items-end gap-x-4 gap-y-1 px-5 pt-5 pb-2 text-[12.5px]">
        <h2 id="log-levels-title" className="font-medium">
          {text.title}
        </h2>
        <span className="grow" />
        <span className="flex items-center gap-1.5 text-foreground-secondary">
          <InfoIcon className="size-3" />
          {text.note}
        </span>
      </div>
      {!isPending && (
        <p className="m-0 flex gap-4 px-5 pb-2 font-mono text-[11.5px] text-muted-foreground">
          {services.map(({ service, read: { data } }) => (
            <span key={service}>
              {text.instances(
                serviceLabels[service],
                data?.reports.length ?? 0,
                data?.receivers ?? 0,
              )}
            </span>
          ))}
        </p>
      )}
      {isError && <p className="px-5 pb-2 text-sm text-muted-foreground">{text.loadFailed}</p>}
      {isPending ? (
        <output aria-label={text.loading} className="flex flex-col gap-2 px-5">
          <SkeletonList count={3} className="h-9" />
        </output>
      ) : (
        <OperationsTable label={text.title} columns={columns} className="whitespace-nowrap">
          {services.map(({ service, read }) => {
            const rows = logLevelRows(service, read.data);
            return rows.length === 0 ? (
              <tr key={service} className="border-b border-border">
                <td className="px-4 py-3">{serviceLabels[service]}</td>
                <td colSpan={5} className="px-4 py-3 text-muted-foreground">
                  {text.noInstance}
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <LogLevelTableRow
                  key={`${service}|${logLevelRowKey(row)}`}
                  row={row}
                  selected={service === selected.service && row.target === selected.target}
                />
              ))
            );
          })}
        </OperationsTable>
      )}
    </section>
  );
};
