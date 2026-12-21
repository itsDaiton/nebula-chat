import type { ReactNode } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import type { ChangeAdminLogLevelBody } from '@/libs/api/generated/model/changeAdminLogLevelBody';
import type { GetAdminLogLevelsService } from '@/libs/api/generated/model/getAdminLogLevelsService';
import type { LogLevelReports } from '@/libs/api/generated/model/logLevelReports';
import type { LogLevelState } from '@/libs/api/generated/model/logLevelState';
import type { Operations } from '@/libs/api/generated/model/operations';

export type LogLevelTtl = 300 | 900 | 3600 | 14400;

export type LogLevelChoice = Extract<ChangeAdminLogLevelBody, { level: string }>['level'];

/** One distinct level a service's instances report for a target: its root, or a temporary change. */
export type LogLevelRow = { service: GetAdminLogLevelsService } & LogLevelState;

export type ServiceLevels = {
  service: GetAdminLogLevelsService;
  read: Pick<UseQueryResult<LogLevelReports>, 'data' | 'isPending' | 'isError'>;
};

type LogLevelForm = {
  service: GetAdminLogLevelsService;
  target: LogLevelState['target'];
  level: LogLevelChoice;
  ttlSeconds: LogLevelTtl;
};

export type LogLevelFormState = LogLevelForm & {
  choose: (patch: Partial<LogLevelForm>) => void;
  reset: () => void;
};

export type LogLevelChoiceFieldProps<T extends string | number> = {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
};

/** The part of a log-level read its refetch interval looks at. */
export type LogLevelsQuery = { state: { data?: LogLevelReports } };

export type LogLevelsTableProps = { services: ServiceLevels[] };

export type LogLevelTableRowProps = { row: LogLevelRow; selected: boolean };

export type LogLevelRevertButtonProps = { row: LogLevelRow };

export type LogLevelPanelProps = { onClose: () => void };

export type OperationsTableProps = {
  label: string;
  columns: { key: string; label: ReactNode; right?: boolean }[];
  className?: string;
  children: ReactNode;
};

export type OperationsTileProps = { label: string; children: ReactNode };

export type OperationsTilesProps = { operations: Operations };

export type QueuesTableProps = { queues: Operations['queues'] };

export type FailedJobsTableProps = { jobs: Operations['failedJobs'] };
