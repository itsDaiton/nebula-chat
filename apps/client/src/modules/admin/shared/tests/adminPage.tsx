import { beforeEach } from 'vitest';
import { usePanelStore } from '@/shared/stores/usePanelStore';
import { aSession, mockGetSession } from '@/test/auth';
import { serveChatPage } from '@/test/chat';
import { server } from '@/test/msw';
import { stubLayoutSizes, stubViewport } from '@/test/viewport';

/** Registers the hooks an admin page test needs: an Admin session, the desktop layout and jsdom sizes. */
export const setUpAdminPageTests = () => {
  stubLayoutSizes();

  beforeEach(() => {
    serveChatPage();
    server.use(
      mockGetSession(
        aSession({
          isAnonymous: false,
          emailVerified: true,
          role: 'admin',
          twoFactorEnabled: true,
          twoFactorVerified: true,
        }),
      ),
    );
    usePanelStore.setState({ leftOpen: true, rightOpen: true, sheetOpen: false });
    stubViewport();
  });
};
