import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getGetUserMockHandler,
  getReadSessionMockHandler,
} from '@/libs/api/generated/admin/admin.msw';
import type { AdminSessionDetail } from '@/libs/api/generated/model/adminSessionDetail';
import { resources } from '@/resources';
import { usePanelStore } from '@/shared/stores/usePanelStore';
import { API_ROUTE, mockApiError } from '@/test/api';
import { aSession, mockGetSession } from '@/test/auth';
import { serveChatPage } from '@/test/chat';
import { server } from '@/test/msw';
import { renderRoute } from '@/test/renderRoute';

const layout = vi.hoisted(() => ({ isDesktop: true }));
vi.mock('@/shared/hooks/useIsDesktop', () => ({ useIsDesktop: () => layout.isDesktop }));

const { panel, transcript } = resources.admin.sessions;

const SESSION_ID = '0190a1b2-0000-7000-8000-0000000000a1';
const OWNER_ID = '0190a1b2-0000-7000-8000-00000000000a';

const detail = {
  id: SESSION_ID,
  userId: OWNER_ID,
  title: 'Trip plan',
  model: 'gpt-4o-mini',
  archived: false,
  messageCount: 0,
  createdAt: '2026-10-25T09:14:00Z',
  updatedAt: '2026-10-27T10:00:00Z',
  messages: [],
} as AdminSessionDetail;

beforeEach(() => {
  serveChatPage();
  usePanelStore.setState({ leftOpen: true, rightOpen: true, sheetOpen: false });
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
});

describe('SessionMetaPanel data states', () => {
  it('shows a named skeleton for the owner while the owner loads, then the owner', async () => {
    let release!: () => void;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    server.use(
      getReadSessionMockHandler(detail),
      getGetUserMockHandler(async () => {
        await held;
        return {
          id: OWNER_ID,
          email: 'anna@example.com',
          name: 'Anna Nováková',
          status: 'registered',
          role: 'user',
          twoFactorEnabled: false,
          messagesSent: 1,
          sessionsCount: 1,
          createdAt: '2026-03-12T10:00:00Z',
          updatedAt: '2026-10-27T10:00:00Z',
          ban: null,
          pendingDeletionAt: null,
        };
      }),
    );

    await renderRoute(`/admin/sessions/${SESSION_ID}`);

    expect(await screen.findByRole('status', { name: panel.ownerLoading })).toBeInTheDocument();
    release();
    expect(
      await screen.findByRole('link', { name: panel.openOwner('Anna Nováková') }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('status', { name: panel.ownerLoading })).not.toBeInTheDocument();
  });

  it('shows the owner error, not a skeleton for ever, when the Session cannot be read', async () => {
    server.use(mockApiError('get', API_ROUTE.adminSession, 404));

    await renderRoute(`/admin/sessions/${SESSION_ID}`);

    expect(await screen.findByText(panel.ownerFailed)).toBeInTheDocument();
    expect(screen.getByText(transcript.loadFailed)).toBeInTheDocument();
    expect(screen.queryByRole('status', { name: panel.ownerLoading })).not.toBeInTheDocument();
  });

  it('keeps the transcript error on screen while a retry runs, then shows the Session', async () => {
    server.use(mockApiError('get', API_ROUTE.adminSession, 500));
    await renderRoute(`/admin/sessions/${SESSION_ID}`);
    const retry = await screen.findByRole('button', { name: resources.common.retry });

    let release!: () => void;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    server.use(
      getReadSessionMockHandler(async () => {
        await held;
        return detail;
      }),
    );
    await userEvent.click(retry);
    expect(screen.getByText(transcript.loadFailed)).toBeInTheDocument();

    release();
    expect(await screen.findByText(transcript.empty)).toBeInTheDocument();
    expect(screen.queryByText(transcript.loadFailed)).not.toBeInTheDocument();
  });
});
