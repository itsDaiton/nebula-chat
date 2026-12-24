import { createFileRoute } from '@tanstack/react-router';
import { usePanelStore } from '@/shared/stores/usePanelStore';

// A new chat; the `_chat` layout renders the page. It has nothing to inspect yet, so the Inspector starts closed.
export const Route = createFileRoute('/_app/_chat/')({
  onEnter: () => usePanelStore.getState().closeNewChatPanel(),
});
