import type { InfiniteData, QueryKey } from '@tanstack/react-query';
import type { ReactElement } from 'react';
import type { Session } from '@/libs/api/generated/model/session';
import type { SessionPage } from '@/libs/api/generated/model/sessionPage';
import type { Shortcut } from '@/shared/types/types';

export type SessionListItemProps = {
  session: Session;
  /** The time the relative age is measured against, in ms. */
  now: number;
  onNavigate?: () => void;
  onArchive: (session: Session) => void;
};

export type SessionListSkeletonsProps = {
  count?: number;
};

export type UseInfiniteScrollOptions = {
  hasMore: boolean;
  isLoading: boolean;
  onLoadMore: () => void | Promise<void>;
  threshold?: number;
};

export type SessionsListProps = {
  /** Called after the list navigates, so the mobile drawer can close. */
  onNavigate?: () => void;
};

type NavigationRowBase = {
  id: string;
  icon: ReactElement;
  label: string;
  action: 'newChat' | 'search' | 'files' | 'aiStudio';
};

export type NavigationAction =
  | (NavigationRowBase & { shortcut: Shortcut; isSoon?: never })
  | (NavigationRowBase & { isSoon: true; shortcut?: never });

export type NavigationRowProps = {
  action: NavigationAction;
  onClick: () => void;
};

/** The list cache an archive edits, kept so a failed archive can put it back. */
export type ArchiveContext = {
  snapshot: [QueryKey, InfiniteData<SessionPage> | undefined][];
  title?: string;
};

export type SessionTitleProps = {
  sessionId: string;
  title: string;
};

export type SessionTitleEditState = {
  editingSessionId: string | null;
  startEditing: (sessionId: string) => void;
  stopEditing: () => void;
};
