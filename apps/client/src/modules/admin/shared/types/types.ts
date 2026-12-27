import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import type { UseQueryOptions, UseQueryResult } from '@tanstack/react-query';
import type { ColumnDef, RowData } from '@tanstack/react-table';
import type { AuditEntry } from '@/libs/api/generated/model/auditEntry';
import type { ErrorEnvelope } from '@/libs/api/generated/model/errorEnvelope';
import type { ErrorType } from '@/libs/api/client';

export type AdminColumnMeta = {
  /** What leaves first as the table narrows: `low` beside an open panel or at 1024, `medium` on a phone. */
  priority?: 'low' | 'medium';
  /** A width class for free text, which gives way and is cut before the table outgrows its sheet. */
  share?: string;
};

export type AdminTableFeatures = { columnMeta: AdminColumnMeta };

export type AdminColumns<TRow extends RowData> = ColumnDef<AdminTableFeatures, TRow>[];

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
};

export type AdminNavGroup = { label?: string; pages: AdminNavPage[] };

export type AdminNavProps = { onNavigate?: () => void };

export type AdminNavItemProps = { page: AdminNavPage; onNavigate?: () => void };

export type AdminPageTitleProps = { children: ReactNode; actions?: ReactNode };

export type AdminFactsProps = { facts: [term: string, value: ReactNode][] };

export type AdminDataTableProps<TRow extends { id: string }, TSearch, TData> = {
  columns: AdminColumns<TRow>;
  /** Draws a row on a phone, where the table becomes a list; without it the table stays. */
  renderPhoneRow?: (row: TRow) => ReactNode;
  search: TSearch;
  queryOptions: (
    search: TSearch,
  ) => UseQueryOptions<TData, ErrorType<ErrorEnvelope>, AdminPage<TRow>>;
  selectedId?: string;
  onSelect: (id: string) => void;
  paging: AdminPaging;
  /** Stands above the empty message: the page's icon in the navigation. */
  icon: LucideIcon;
  text: AdminTableText;
};

type AdminRowsProps<TRow> = {
  rows: TRow[];
  /** Names the table or list. */
  title: string;
  /** The rows are the last page's while the next one loads. */
  busy: boolean;
  selectedId?: string;
  onSelect: (id: string) => void;
};

export type AdminTableGridProps<TRow extends { id: string }> = AdminRowsProps<TRow> & {
  columns: AdminColumns<TRow>;
};

export type AdminPhoneListProps<TRow> = AdminRowsProps<TRow> & {
  renderPhoneRow: (row: TRow) => ReactNode;
};

/** The tab's own copy in `resources`: its title names the table. */
type AdminTableText = { title: string; empty: string; emptyHint: string; loadFailed: string };

export type AdminTableStatusProps = {
  /** The table's page query; one that already holds rows keeps them when a refetch fails. */
  query: Pick<UseQueryResult<{ rows: unknown[] }>, 'data' | 'isPending' | 'error' | 'refetch'>;
  icon: LucideIcon;
  text: AdminTableText;
};

type AdminPaging = {
  /** Whether a page came before this one. */
  canPrevious: boolean;
  onPrevious: () => void;
  /** Moves to the page after this one. */
  onNext: (cursor: string) => void;
};

export type AdminTablePagerProps = AdminPaging & {
  /** Rows on this page; undefined until the first page loads. */
  shown: number | undefined;
  nextCursor: string | null | undefined;
};

export type AdminActorCellProps = { entry: AuditEntry };

export type AdminTargetCellProps = { entry: AuditEntry };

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

export type AdminChoiceFilterProps<TValue extends string> = {
  icon: LucideIcon;
  label: string;
  value: TValue | undefined;
  options: { value: TValue; label: string }[];
  onChange: (value: TValue | undefined) => void;
};

export type AdminDateFilterProps = {
  from: string | undefined;
  to: string | undefined;
  onChange: AdminDateChange;
};

export type AdminSearchInputProps = {
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  label: string;
  placeholder: string;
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

export type AdminSortMenuProps<TColumn extends string> = {
  options: { value: TColumn; label: string }[];
  sort: TColumn;
  dir: 'asc' | 'desc';
  onChange: (order: { sort: TColumn; dir: 'asc' | 'desc' }) => void;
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

export type AdminDeltaProps = {
  delta: KpiDelta | null;
  /** The comparison written out after the change; left out, only a screen reader hears it. */
  versus?: string;
};

export type AdminFiguresProps = { children: ReactNode };

export type AdminFigureProps = {
  label: string;
  value: string;
  delta: KpiDelta | null;
  /** The figure the chart draws. */
  active: boolean;
  /** Makes the figure a button that puts it on the chart. */
  onSelect?: () => void;
};

type AdminSegmentOption<T extends string | number> = { value: T; label: string };

export type AdminSegmentedProps<T extends string | number> = {
  label: string;
  value: T;
  options: AdminSegmentOption<T>[];
  onChange: (value: T) => void;
};

export type AdminPanelProps = { onClose: () => void };

export type AdminDetailEmptyProps = { hint: string };

export type RetirableChoice = { value: string; label: string };
