import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import type { QueryKey, UseQueryOptions } from '@tanstack/react-query';
import type { ColumnDef, RowData } from '@tanstack/react-table';
import type { adminTableFeatures } from '@/modules/admin/shared/utils/adminTableFeatures';
import type { AuditEntry } from '@/libs/api/generated/model/auditEntry';
import type { ErrorEnvelope } from '@/libs/api/generated/model/errorEnvelope';
import type { ErrorType } from '@/libs/api/client';

export type AdminTableFeatures = typeof adminTableFeatures;

/** One server page of an admin table: its rows and where the next one starts. */
export type AdminPage<TRow> = { rows: TRow[]; nextCursor: string | null; total?: number };

type AdminNavPage = {
  id: string;
  label: string;
  icon: LucideIcon;
  to:
    | '/admin'
    | '/admin/audit'
    | '/admin/operations'
    | '/admin/runs'
    | '/admin/sessions'
    | '/admin/usage'
    | '/admin/users';
  /** The page has selectable rows, so the right panel and its toggle exist. */
  hasDetail?: boolean;
};

export type AdminNavGroup = { label?: string; pages: AdminNavPage[] };

export type AdminNavProps = { onNavigate?: () => void };

export type AdminNavItemProps = { page: AdminNavPage; onNavigate?: () => void };

/** The row an admin table's right panel shows, and the route it belongs to. */
type AdminSelection = { path: string; id: string; title: string; detail: ReactNode };

export type AdminPageTitleProps = {
  children: ReactNode;
  /** Controls at the end of the title row, such as a range switch or Refresh. */
  actions?: ReactNode;
};

export type AdminFactsProps = { facts: [string, ReactNode][] };

export type AdminDetailPanelProps = { path: string; onClose: () => void };

export type AdminDetailState = {
  selection: AdminSelection | null;
  select: (selection: AdminSelection) => void;
  clear: () => void;
};

export type AdminDataTableProps<TRow extends RowData, TSearch, TData> = {
  columns: ColumnDef<AdminTableFeatures, TRow, any>[];
  search: TSearch;
  queryOptions: (
    search: TSearch,
  ) => UseQueryOptions<TData, ErrorType<ErrorEnvelope>, AdminPage<TRow>, QueryKey>;
  getRowId: (row: TRow) => string;
  selectedId?: string;
  onSelect: (row: TRow) => void;
  /** Moves to the page after this one. */
  onNext: (cursor: string) => void;
  /** Whether a page came before this one. */
  canPrevious: boolean;
  onPrevious: () => void;
  label: string;
  empty: ReactNode;
  errorMessage: string;
};

export type AdminActorCellProps = { entry: AuditEntry };

type AdminDateChange = (patch: { from?: string; to?: string }) => void;

export type AdminFilterChipProps = {
  children: ReactNode;
  /** A filter that holds a value is filled; one that doesn't is a quiet dashed chip. */
  active: boolean;
  dashed?: boolean;
  /** Names the × that clears the filter; without it the chip has none. */
  clearLabel?: string;
  onClear?: () => void;
};

export type AdminChoiceFilterProps = {
  icon: LucideIcon;
  label: string;
  value: string | undefined;
  options: { value: string; label: string }[];
  onChange: (value: string | undefined) => void;
};

export type AdminDateFilterProps = {
  from: string | undefined;
  to: string | undefined;
  onChange: AdminDateChange;
};

export type AdminSearchInputProps = {
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  /** The box's accessible name and placeholder; the Users page's by default. */
  label?: string;
  placeholder?: string;
};

export type AdminLastActiveProps = { at: string; long?: boolean };

/** The slice of a route the admin table hooks read and write: its search and a navigate that patches it. */
export type AdminRouteApi<TSearch> = {
  useSearch: () => TSearch;
  useNavigate: () => (options: {
    search: (previous: TSearch) => TSearch;
    replace?: boolean;
  }) => unknown;
};

export type AdminSortSearch<TColumn extends string> = {
  sort?: TColumn;
  dir?: 'asc' | 'desc';
  cursor?: string;
};

export type AdminSortHeaderProps<
  TColumn extends string,
  TSearch extends AdminSortSearch<TColumn>,
> = {
  route: AdminRouteApi<TSearch>;
  defaults: { sort?: TColumn; dir: 'asc' | 'desc' };
  /** Left out for a table the API orders by one thing only: the header is then always active. */
  column?: TColumn;
  label: string;
  alignRight?: boolean;
};

export type AdminOwnerLinkProps = { owner: { id: string; name: string }; className?: string };

export type AdminToggleChipProps = {
  active: boolean;
  /** A dashed chip is an opt-in rather than a value. */
  dashed?: boolean;
  className?: string;
  onClick: () => void;
  children: ReactNode;
};

export type CursorPagingOptions = {
  cursor: string | undefined;
  onCursor: (cursor: string) => void;
  /** Where Previous lands when there is no history to go back to, such as a pasted link. */
  onRestart: () => void;
};

export type AdminOwnerFilterProps = { userId: string; onClear: () => void };

export type KpiDelta = { direction: 'up' | 'down' | 'flat'; text: string };

type AdminSegmentOption<T extends string> = { value: T; label: string };

export type AdminSegmentedProps<T extends string> = {
  label: string;
  value: T;
  options: AdminSegmentOption<T>[];
  onChange: (value: T) => void;
};
