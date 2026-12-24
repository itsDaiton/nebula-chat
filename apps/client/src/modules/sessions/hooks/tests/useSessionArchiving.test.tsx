import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { resources } from '@/resources';
import { server } from '@/test/msw';
import { describe, expect, it, vi } from 'vitest';
import {
  FIRST,
  SECOND,
  sessions,
  serveArchive,
  serveRestore,
  renderPanel,
  panel,
  setUpLeftPanelTests,
} from '@/test/leftPanel';

setUpLeftPanelTests();

describe('archiving a Session', () => {
  it('removes it at once, tells the server and offers an undo', async () => {
    const archived = vi.fn();
    serveArchive(archived);
    await renderPanel();
    await screen.findByText(sessions[1].title);

    await userEvent.click(
      screen.getByRole('button', { name: `${resources.sessions.archive} ${sessions[1].title}` }),
    );

    await waitFor(() =>
      expect(screen.queryByRole('link', { name: sessions[1].title })).not.toBeInTheDocument(),
    );
    await waitFor(() => expect(archived).toHaveBeenCalledWith(SECOND));
    const toast = (await screen.findByText(resources.sessions.archived)).closest('li');
    expect(toast).toBeVisible();
    expect(toast).toHaveTextContent(sessions[1].title);
  });

  it('brings the Session back when the user undoes it', async () => {
    const restored = vi.fn();
    serveArchive();
    serveRestore(restored);
    await renderPanel();
    await screen.findByText(sessions[1].title);
    await userEvent.click(
      screen.getByRole('button', { name: `${resources.sessions.archive} ${sessions[1].title}` }),
    );

    await userEvent.click(await screen.findByRole('button', { name: resources.sessions.undo }));

    await waitFor(() => expect(restored).toHaveBeenCalledWith(SECOND));
    expect(await screen.findByText(sessions[1].title)).toBeInTheDocument();
    expect(
      await screen.findByText(resources.settings.archived.restored(sessions[1].title)),
    ).toBeVisible();
  });

  it('puts the Session back and tells the user when the server refuses', async () => {
    server.use(
      http.post('*/api/sessions/:sessionId/archive', () =>
        HttpResponse.json(
          { error: { code: 'Internal', message: 'Could not archive' } },
          { status: 500 },
        ),
      ),
    );
    await renderPanel();
    await screen.findByText(sessions[1].title);

    await userEvent.click(
      screen.getByRole('button', { name: `${resources.sessions.archive} ${sessions[1].title}` }),
    );

    expect(await screen.findByText(sessions[1].title)).toBeInTheDocument();
    expect(await screen.findByText(/Could not archive|went wrong/i)).toBeVisible();
  });

  it('opens a new chat when the open Session is the one archived', async () => {
    serveArchive();
    const { router } = await renderPanel(`/s/${FIRST}`);
    await panel().findByText(sessions[0].title);

    await userEvent.click(
      screen.getByRole('button', { name: `${resources.sessions.archive} ${sessions[0].title}` }),
    );

    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
  });
});
