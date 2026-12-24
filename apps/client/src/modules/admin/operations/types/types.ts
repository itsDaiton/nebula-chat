import type { ReactNode } from 'react';
import type { Operations } from '@/libs/api/generated/model/operations';

export type OperationsTableProps = {
  label: string;
  columns: { key: string; label: string; right?: boolean }[];
  children: ReactNode;
};

export type OperationsTileProps = {
  label: string;
  /** One line under the figure: what it is made of. */
  note: string;
  className?: string;
  children: ReactNode;
};

export type OperationsTilesProps = { operations: Operations };

export type QueuesTableProps = { queues: Operations['queues'] };

export type FailedJobsTableProps = { jobs: Operations['failedJobs'] };
