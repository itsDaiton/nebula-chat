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
  onArchive: (sessionId: string) => void;
};

export type SessionSkeletonsProps = {
  count?: number;
};

export type UseInfiniteScrollOptions = {
  hasMore: boolean;
  isLoading: boolean;
  onLoadMore: () => void | Promise<void>;
};

export type SessionsListProps = {
  /** Called after the list navigates, so the mobile drawer can close. */
  onNavigate?: () => void;
};

export type NavigationRowProps = {
  icon: ReactElement;
  label: string;
  target: 'soon' | { open: () => void; shortcut: Shortcut };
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
