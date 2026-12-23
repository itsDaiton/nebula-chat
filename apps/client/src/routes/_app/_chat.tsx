import { createFileRoute } from '@tanstack/react-router';
import { ChatPage } from '@/modules/chat/ChatPage';
import { AppShell } from '@/shared/components/layout/AppShell';

// The chat of `/` and `/s/$id`. The layout renders it, not the two routes: a new chat moves from one to the other
// as its first reply ends, and a page per route would rebuild the thread on screen.
export const Route = createFileRoute('/_app/_chat')({
  component: () => (
    <AppShell>
      <ChatPage />
    </AppShell>
  ),
});
