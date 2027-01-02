import { addMonths, format } from 'date-fns';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { resources } from '@/resources';
import {
  panelButton,
  detailOf,
  openUserPanel,
  serveUser,
  setUpUserActionsTests,
} from '@/modules/admin/users/tests/userActions';
import { server } from '@/test/msw';

const text = resources.admin.users;
const actions = text.actions;

setUpUserActionsTests();

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe('Ban dialog', () => {
  it('offers no day the form would refuse, counting days in UTC as the server does', async () => {
    // 20:00 on 29 Nov in Los Angeles is already 30 Nov in UTC, so 30 Nov is not a future day yet.
    vi.stubEnv('TZ', 'America/Los_Angeles');
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-30T04:00:00Z'));
    serveUser(detailOf());
    const panel = await openUserPanel();

    await userEvent.click(panelButton(panel, actions.ban));
    const dialog = await screen.findByRole('alertdialog');
    await userEvent.click(within(dialog).getByRole('button', { name: text.ban.untilDate }));
    await userEvent.click(within(dialog).getByRole('button', { name: text.ban.date }));

    expect(
      await screen.findByRole('button', { name: /November 30(st|nd|rd|th), 2026/ }),
    ).toBeDisabled();
    expect(screen.getByRole('button', { name: /November 29(st|nd|rd|th), 2026/ })).toBeDisabled();
  });

  it('bans permanently with a required reason', async () => {
    const bodies: unknown[] = [];
    serveUser(detailOf());
    server.use(
      http.post('*/api/admin/users/:id/ban', async ({ request }) => {
        bodies.push(await request.json());
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const panel = await openUserPanel();

    await userEvent.click(panelButton(panel, actions.ban));
    const dialog = await screen.findByRole('alertdialog', {
      name: text.ban.title('anna@example.com'),
    });
    await userEvent.click(within(dialog).getByRole('button', { name: text.ban.confirm }));
    expect(await within(dialog).findByText(text.ban.reasonRequired)).toBeInTheDocument();
    expect(bodies).toEqual([]);

    await userEvent.type(within(dialog).getByRole('textbox', { name: /Reason/ }), 'Spam');
    await userEvent.click(within(dialog).getByRole('button', { name: text.ban.confirm }));

    await waitFor(() => expect(bodies).toEqual([{ reason: 'Spam' }]));
    expect(await screen.findByText(actions.banned('anna@example.com'))).toBeInTheDocument();
  });

  it('sends the internal note beside the reason, each labelled for who sees it', async () => {
    const bodies: unknown[] = [];
    serveUser(detailOf());
    server.use(
      http.post('*/api/admin/users/:id/ban', async ({ request }) => {
        bodies.push(await request.json());
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const panel = await openUserPanel();

    await userEvent.click(panelButton(panel, actions.ban));
    const dialog = await screen.findByRole('alertdialog');
    expect(within(dialog).getByText(text.ban.reasonHint)).toBeInTheDocument();
    expect(within(dialog).getByText(text.ban.noteHint)).toBeInTheDocument();
    await userEvent.type(within(dialog).getByRole('textbox', { name: /Reason/ }), 'Spam');
    await userEvent.type(
      within(dialog).getByRole('textbox', { name: /Internal note/ }),
      'Ticket 7',
    );
    await userEvent.click(within(dialog).getByRole('button', { name: text.ban.confirm }));

    await waitFor(() => expect(bodies).toEqual([{ reason: 'Spam', note: 'Ticket 7' }]));
  });

  it('rejects a note over 2000 characters and sends nothing', async () => {
    const bodies: unknown[] = [];
    serveUser(detailOf());
    server.use(
      http.post('*/api/admin/users/:id/ban', async ({ request }) => {
        bodies.push(await request.json());
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const panel = await openUserPanel();

    await userEvent.click(panelButton(panel, actions.ban));
    const dialog = await screen.findByRole('alertdialog');
    await userEvent.type(within(dialog).getByRole('textbox', { name: /Reason/ }), 'Spam');
    await userEvent.click(within(dialog).getByRole('textbox', { name: /Internal note/ }));
    await userEvent.paste('x'.repeat(2001));
    await userEvent.click(within(dialog).getByRole('button', { name: text.ban.confirm }));

    expect(await within(dialog).findByText(text.ban.noteTooLong)).toBeInTheDocument();
    expect(bodies).toEqual([]);
  });

  it('bans until a future date and rejects a past one', async () => {
    const bodies: unknown[] = [];
    serveUser(detailOf());
    server.use(
      http.post('*/api/admin/users/:id/ban', async ({ request }) => {
        bodies.push(await request.json());
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const panel = await openUserPanel();

    await userEvent.click(panelButton(panel, actions.ban));
    const dialog = await screen.findByRole('alertdialog');
    await userEvent.type(within(dialog).getByRole('textbox', { name: /Reason/ }), 'Spam');
    await userEvent.click(within(dialog).getByRole('button', { name: text.ban.untilDate }));

    await userEvent.click(within(dialog).getByRole('button', { name: text.ban.confirm }));
    expect(await within(dialog).findByText(text.ban.dateRequired)).toBeInTheDocument();
    expect(bodies).toEqual([]);

    await userEvent.click(within(dialog).getByRole('button', { name: text.ban.date }));
    await userEvent.click(await screen.findByRole('button', { name: /next month/i }));
    const next = addMonths(new Date(), 1);
    const day = await screen.findByRole('button', {
      name: new RegExp(`${format(next, 'MMMM')} 15(st|nd|rd|th), ${format(next, 'yyyy')}`),
    });
    await userEvent.click(day);
    await userEvent.click(within(dialog).getByRole('button', { name: text.ban.confirm }));

    await waitFor(() =>
      expect(bodies).toEqual([
        { reason: 'Spam', expiresAt: `${format(next, 'yyyy-MM')}-15T23:59:59.000Z` },
      ]),
    );
  });

  it('shows the confirm button busy while the ban is pending', async () => {
    serveUser(detailOf());
    server.use(
      http.post('*/api/admin/users/:id/ban', () => new Promise<Response>(() => undefined)),
    );
    const panel = await openUserPanel();

    await userEvent.click(panelButton(panel, actions.ban));
    const dialog = await screen.findByRole('alertdialog');
    await userEvent.type(within(dialog).getByRole('textbox', { name: /Reason/ }), 'Spam');
    await userEvent.click(within(dialog).getByRole('button', { name: text.ban.confirm }));

    const pending = await within(dialog).findByRole('button', { name: text.ban.confirming });
    expect(pending).toHaveAttribute('aria-busy', 'true');
    expect(pending).toBeDisabled();
  });
});
