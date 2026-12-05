import type { usersSearchSchema } from '@/modules/admin/users/utils/usersSearch';
import type { z } from 'zod';
import type { banSchema } from '@/modules/admin/users/utils/banSchema';
import type { ReactNode } from 'react';
import type { AdminUserDetail } from '@/libs/api/generated/model/adminUserDetail';
import type { AdminUserSummaryStatus } from '@/libs/api/generated/model/adminUserSummaryStatus';
import type { ListUsersSortBy } from '@/libs/api/generated/model/listUsersSortBy';
import type { ListUsersStatusItem } from '@/libs/api/generated/model/listUsersStatusItem';

/** What the Users page's URL holds: search, filters, sort, the page cursor and the open User. */
export type UsersSearch = z.infer<typeof usersSearchSchema>;

export type UserFiltersProps = {
  search: UsersSearch;
  /** `replace` keeps typing in the search box out of the history. */
  onChange: (patch: Partial<UsersSearch>, replace?: boolean) => void;
};

/** One toggle in the Users toolbar; a dashed one is an opt-in rather than a status. */
export type UserStatusChip = { status: ListUsersStatusItem; label: string; dashed?: boolean };

export type UserSortHeaderProps = { column: ListUsersSortBy; label: string; alignRight?: boolean };

export type UserStatusBadgeProps = { status: AdminUserSummaryStatus };

export type UserDetailPanelProps = { onClose: () => void };

export type UserDetailProps = { user: AdminUserDetail };

export type UserBanNoticeProps = { ban: NonNullable<AdminUserDetail['ban']> };

export type UserSessionsListProps = { userId: string };

type UserActionRule = { disabledReason?: string };

export type UserActionRules = {
  role: UserActionRule;
  ban: UserActionRule;
  restore: UserActionRule;
};

export type UserActionContext = { lastAdmin: boolean; self: boolean };

export type UserActionsProps = { user: AdminUserDetail };

export type UserActionButtonProps = {
  label: string;
  icon: ReactNode;
  disabledReason?: string;
  onClick: () => void;
};

export type UserConfirmDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  pending: boolean;
  onConfirm: () => void;
};

export type BanDialogProps = {
  user: AdminUserDetail;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export type BanValues = z.infer<typeof banSchema>;

type UserActionDialog = 'role' | 'ban' | 'unban' | 'restore';

export type UserActionState = {
  open: UserActionDialog | null;
  show: (dialog: UserActionDialog) => void;
  close: () => void;
};
