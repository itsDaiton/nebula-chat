import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  getGetAdminOverviewMockHandler,
  getListAuditEntriesMockHandler,
} from '@/libs/api/generated/admin/admin.msw';
import type { AdminOverview } from '@/libs/api/generated/model/adminOverview';
import { resources } from '@/resources';
import { usePanelStore } from '@/shared/stores/usePanelStore';
import { aSession, mockGetSession } from '@/test/auth';
import { serveChatPage } from '@/test/chat';
import { server } from '@/test/msw';
import { renderRoute } from '@/test/renderRoute';
import { TICK_MARGIN_MS } from '@/test/time';
import { stubViewport } from '@/test/viewport';

const text = resources.admin.overview;

const kpi = (total: number, previousTotal: number) => ({
  total,
  previousTotal,
  series: [1, 3, 2, 5],
});

const anOverview = (overrides: Partial<AdminOverview> = {}): AdminOverview => ({
  range: '30d',
  days: ['2026-11-07', '2026-11-08', '2026-11-09', '2026-11-10'],
  kpis: {
    dailyActiveUsers: kpi(214, 190),
    weeklyActiveUsers: kpi(1082, 1000),
    newRegistrations: kpi(96, 100),
    messagesSent: kpi(18240, 15000),
    estimatedSpend: kpi(142.8, 121.8),
    guestConversion: {
      conversions: 8,
      previousConversions: 6,
      rate: 0.068,
      previousRate: 0.059,
      series: [0, 1, 0, 2],
    },
  },
  ...overrides,
});

const figure = (label: string) => screen.getByRole('button', { name: new RegExp(`^${label}`) });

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
    getListAuditEntriesMockHandler({
      entries: [
        {
          id: '0190a1b2-0000-7000-8000-000000000001',
          actorType: 'operator',
          actorUserId: null,
          actorName: null,
          action: 'admin.granted',
          targetType: 'user',
          targetId: 'tomas',
          targetLabel: 'tomas@example.com',
          detail: { role: { from: 'user', to: 'admin' } },
          createdAt: new Date(Date.now() - 14 * 60_000 - TICK_MARGIN_MS).toISOString(),
        },
        {
          id: '0190a1b2-0000-7000-8000-000000000002',
          actorType: 'admin',
          actorUserId: '0190a1b2-0000-7000-8000-0000000000aa',
          actorName: 'Jana K.',
          action: 'log_level.changed',
          targetType: 'service',
          targetId: 'worker',
          targetLabel: null,
          detail: { service: 'worker', target: 'llm', level: 'debug', ttlSeconds: 900 },
          createdAt: new Date(Date.now() - 20 * 60_000 - TICK_MARGIN_MS).toISOString(),
        },
      ],
      nextCursor: null,
      hasMore: false,
      total: 2,
    }),
  );
  usePanelStore.setState({ leftOpen: true, rightOpen: true, sheetOpen: false });
  stubViewport();
});

describe('Overview page', () => {
  it('lands /admin on the Overview with every figure, and Messages sent on the chart', async () => {
    server.use(getGetAdminOverviewMockHandler(anOverview()));

    const { router } = await renderRoute('/admin');

    expect(await screen.findByRole('heading', { name: text.title })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/admin');
    expect(await screen.findByRole('img', { name: text.charts.messagesSent })).toBeInTheDocument();
    expect(screen.getByText(text.previousDays('4'))).toBeInTheDocument();
    const messages = figure(text.tiles.messagesSent);
    expect(messages).toHaveAttribute('aria-pressed', 'true');
    expect(messages).toHaveTextContent('18,240');
    expect(figure(text.tiles.dailyActiveUsers)).toHaveAttribute('aria-pressed', 'false');
    expect(figure(text.tiles.dailyActiveUsers)).toHaveTextContent(/214.*12\.6%/);
    expect(figure(text.tiles.weeklyActiveUsers)).toHaveTextContent('1,082');
    expect(figure(text.tiles.newRegistrations)).toHaveTextContent('4.0%');
    expect(figure(text.tiles.guestConversion)).toHaveTextContent(/6\.8%.*0\.9 pt/);
    expect(figure(text.tiles.estimatedSpend)).toHaveTextContent(/\$142\.80.*17\.2%/);
  });

  it('puts another figure on the chart and in the URL, keeping the range', async () => {
    server.use(getGetAdminOverviewMockHandler(anOverview()));
    const { router } = await renderRoute('/admin?range=90d');
    await screen.findByRole('img', { name: text.charts.messagesSent });

    await userEvent.click(figure(text.tiles.estimatedSpend));

    expect(
      await screen.findByRole('img', { name: text.charts.estimatedSpend }),
    ).toBeInTheDocument();
    expect(figure(text.tiles.estimatedSpend)).toHaveAttribute('aria-pressed', 'true');
    expect(router.state.location.search).toEqual({ range: '90d', figure: 'estimatedSpend' });

    const ranges = screen.getByRole('group', { name: text.rangeLabel });
    await userEvent.click(within(ranges).getByRole('button', { name: '7d' }));

    await waitFor(() =>
      expect(router.state.location.search).toEqual({ range: '7d', figure: 'estimatedSpend' }),
    );
  });

  it('opens on the figure in the URL, with its days as a table for screen readers', async () => {
    server.use(getGetAdminOverviewMockHandler(anOverview()));

    await renderRoute('/admin?figure=guestConversion');

    const name = text.charts.guestConversion;
    expect(await screen.findByRole('img', { name })).toBeInTheDocument();
    expect(figure(text.tiles.guestConversion)).toHaveAttribute('aria-pressed', 'true');
    // The rate is for the whole range; its days are counts.
    expect(
      within(screen.getByRole('table', { name })).getByRole('row', { name: '10 Nov 2' }),
    ).toBeInTheDocument();
  });

  it('switches the range through the URL and the request', async () => {
    const ranges: (string | null)[] = [];
    server.use(
      getGetAdminOverviewMockHandler(({ request }) => {
        ranges.push(new URL(request.url).searchParams.get('range'));
        return anOverview();
      }),
    );

    const { router } = await renderRoute('/admin');
    const group = await screen.findByRole('group', { name: text.rangeLabel });
    expect(within(group).getByRole('button', { name: '30d' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await userEvent.click(within(group).getByRole('button', { name: '7d' }));

    await waitFor(() => expect(router.state.location.search).toEqual({ range: '7d' }));
    await waitFor(() => expect(ranges).toContain('7d'));
    expect(within(group).getByRole('button', { name: '7d' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('opens on the range in the URL', async () => {
    server.use(getGetAdminOverviewMockHandler(anOverview({ range: '90d' })));

    await renderRoute('/admin?range=90d');

    const group = await screen.findByRole('group', { name: text.rangeLabel });
    expect(within(group).getByRole('button', { name: '90d' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('lists the latest Audit entries with a link to the Audit log, and shows no right panel', async () => {
    server.use(getGetAdminOverviewMockHandler(anOverview()));

    await renderRoute('/admin');

    expect(await screen.findByText('admin.granted')).toBeInTheDocument();
    expect(screen.getByText('tomas@example.com')).toBeInTheDocument();
    expect(screen.getByText('14 minutes ago')).toBeInTheDocument();
    expect(screen.getByText('log_level.changed')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: new RegExp(text.viewAll) })).toHaveAttribute(
      'href',
      '/admin/audit',
    );
    expect(screen.getByRole('cell', { name: 'service worker' })).toBeInTheDocument();
    expect(screen.getByRole('code')).toHaveTextContent(/^worker$/);
    expect(
      screen.queryByRole('complementary', { name: resources.shell.inspector }),
    ).not.toBeInTheDocument();
  });

  it('marks only the Overview as current in the navigation', async () => {
    server.use(getGetAdminOverviewMockHandler(anOverview()));

    await renderRoute('/admin');

    const nav = await screen.findByRole('navigation', { name: resources.admin.nav.label });
    expect(within(nav).getByRole('link', { name: resources.admin.nav.overview })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(within(nav).getByRole('link', { name: resources.admin.nav.audit })).not.toHaveAttribute(
      'aria-current',
    );
  });

  it('shows skeletons while the Overview loads, then the figures', async () => {
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    server.use(
      getGetAdminOverviewMockHandler(async () => {
        await held;
        return anOverview();
      }),
    );

    await renderRoute('/admin');

    expect(await screen.findByRole('status', { name: text.loading })).toBeInTheDocument();
    release();
    expect(await screen.findByRole('region', { name: text.tilesLabel })).toHaveTextContent('214');
    expect(screen.queryByRole('status', { name: text.loading })).not.toBeInTheDocument();
  });

  it('keeps the tiles on screen, dimmed and busy, while a new range loads', async () => {
    server.use(
      getGetAdminOverviewMockHandler(async ({ request }) => {
        if (new URL(request.url).searchParams.get('range') === '7d') await delay('infinite');
        return anOverview();
      }),
    );

    await renderRoute('/admin');
    const tiles = await screen.findByRole('region', { name: text.tilesLabel });
    await waitFor(() => expect(tiles).toHaveTextContent('214'));
    expect(tiles).toHaveAttribute('aria-busy', 'false');

    const group = screen.getByRole('group', { name: text.rangeLabel });
    await userEvent.click(within(group).getByRole('button', { name: '7d' }));

    await waitFor(() =>
      expect(screen.getByRole('region', { name: text.tilesLabel })).toHaveAttribute(
        'aria-busy',
        'true',
      ),
    );
    expect(screen.getByRole('region', { name: text.tilesLabel })).toHaveTextContent('214');
    expect(screen.queryByRole('status', { name: text.loading })).not.toBeInTheDocument();
  });

  it('shows row skeletons while the latest Audit entries load, then the entries', async () => {
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    server.use(
      getGetAdminOverviewMockHandler(anOverview()),
      getListAuditEntriesMockHandler(async () => {
        await held;
        return { entries: [], nextCursor: null, hasMore: false, total: 0 };
      }),
    );

    await renderRoute('/admin');

    expect(await screen.findByRole('status', { name: text.latestLoading })).toBeInTheDocument();
    release();
    expect(await screen.findByText(text.latestEmpty)).toBeInTheDocument();
    expect(screen.queryByRole('status', { name: text.latestLoading })).not.toBeInTheDocument();
  });

  it('shows no delta when the previous period had nothing to compare', async () => {
    server.use(
      getGetAdminOverviewMockHandler(
        anOverview({
          kpis: { ...anOverview().kpis, newRegistrations: kpi(5, 0) },
        }),
      ),
    );

    await renderRoute('/admin');

    await waitFor(() => expect(figure(text.tiles.newRegistrations)).toHaveTextContent('5'));
    expect(figure(text.tiles.newRegistrations)).toHaveTextContent(`— ${text.vsPrevious}`);
  });
});
