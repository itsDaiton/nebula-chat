import { useNavigate, useRouterState } from '@tanstack/react-router';
import { SearchIcon, SquarePenIcon } from 'lucide-react';
import { useReconnect } from '@/modules/auth/hooks/useReconnect';
import { useInfiniteScroll } from '@/modules/sessions/hooks/useInfiniteScroll';
import { useSessionArchiving } from '@/modules/sessions/hooks/useSessionArchiving';
import { useSessionList } from '@/modules/sessions/hooks/useSessionList';
import { NavigationRow } from '@/modules/sessions/components/NavigationRow';
import { SessionGroups } from '@/modules/sessions/components/SessionGroups';
import { SessionSkeletons } from '@/modules/sessions/components/SessionSkeletons';
import type { SessionsListProps } from '@/modules/sessions/types/types';
import { resources } from '@/resources';
import { Button } from '@/shared/components/ui/button';
import { FieldError } from '@/shared/components/ui/field';
import { SHORTCUTS } from '@/shared/config/shortcuts';
import { useSearchStore } from '@/shared/stores/useSearchStore';

const { sidebar, sessions: text } = resources;

/** The left panel's body: navigation rows, then the Sessions grouped by day. */
export const SessionsList = ({ onNavigate }: SessionsListProps = {}) => {
  const { sessions, isLoading, isLoadingMore, error, hasMore, loadMore } = useSessionList();
  const { retry, isRetrying } = useReconnect();
  const openSearch = useSearchStore((state) => state.open);
  const navigate = useNavigate();
  const isNewChat = useRouterState({ select: (state) => state.location.pathname === '/' });
  const archive = useSessionArchiving();
  const observerTarget = useInfiniteScroll({
    hasMore,
    isLoading: isLoadingMore,
    onLoadMore: loadMore,
  });

  const startNewChat = () => {
    void navigate({ to: '/' });
    onNavigate?.();
  };
  const search = () => {
    openSearch();
    onNavigate?.();
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <nav className="flex flex-col">
        <NavigationRow
          icon={<SquarePenIcon />}
          label={sidebar.newChat}
          isActive={isNewChat}
          open={startNewChat}
          shortcut={SHORTCUTS.newChat}
        />
        <NavigationRow
          icon={<SearchIcon />}
          label={sidebar.searchChats}
          open={search}
          shortcut={SHORTCUTS.search}
        />
      </nav>
      <section
        aria-label={sidebar.sessions}
        className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 pb-1"
      >
        {error && (
          <div className="flex flex-col items-center gap-2 p-4 text-center text-sm">
            <FieldError className="break-words">{text.loadFailed}</FieldError>
            <Button variant="secondary" size="sm" loading={isRetrying} onClick={retry}>
              {resources.common.retry}
            </Button>
          </div>
        )}
        {isLoading && (
          <output aria-label={text.loading} className="block pt-[18px]">
            <SessionSkeletons />
          </output>
        )}
        {!error && !isLoading && (
          <SessionGroups sessions={sessions} onNavigate={onNavigate} onArchive={archive} />
        )}
        {/* Gone after a failed page, or the row left in view would ask for it again without end. */}
        {!error && <div ref={observerTarget} aria-hidden />}
        {isLoadingMore && (
          <output aria-label={text.loadingMore} className="block">
            <SessionSkeletons count={2} />
          </output>
        )}
      </section>
    </div>
  );
};
