import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { getGetRunMockHandler } from '@/libs/api/generated/runs/runs.msw';
import { RunCard } from '@/modules/chat/components/RunCard';
import { useRunCardStore } from '@/modules/chat/stores/useRunCardStore';
import type { RunCardProps, RunProgress } from '@/modules/chat/types/types';
import { useInspectorStore } from '@/modules/runs/stores/useInspectorStore';
import { resources } from '@/resources';
import { usePanelStore } from '@/shared/stores/usePanelStore';
import { API_ROUTE, mockApiError } from '@/test/api';
import { server } from '@/test/msw';
import { renderWithProviders } from '@/test/render';
import { aRun as aSavedRun, aStep as aSavedStep, RUN_ID } from '@/test/runs';

const { end, stepUnfinished } = resources.runs;

const aRun = (status: RunProgress['status']): RunProgress => ({
  status,
  steps: [
    {
      id: 's1',
      attempt: 1,
      phase: 'intake',
      name: 'language',
      status: 'completed',
      turn: 0,
      parentStepId: null,
    },
    {
      id: 's2',
      attempt: 1,
      phase: 'delegate',
      name: 'analyst',
      status: 'running',
      turn: 1,
      parentStepId: 'plan-1',
    },
  ],
});

const rowsOf = (group: string) =>
  within(screen.getByRole('region', { name: group }))
    .getAllByRole('listitem')
    .map((row) => `${row.textContent}: ${within(row).getByRole('img').getAttribute('aria-label')}`);

const stepStates = () =>
  screen
    .getAllByRole('listitem')
    .map((row) => within(row).getByRole('img').getAttribute('aria-label'));

const renderCard = (props: Omit<RunCardProps, 'runId'> = {}) =>
  renderWithProviders(<RunCard runId={RUN_ID} {...props} />);

const toggle = () => screen.findByRole('button', { name: /Show Steps|Hide Steps/ });

beforeEach(() => {
  usePanelStore.setState({ rightOpen: false, sheetOpen: false });
  useInspectorStore.setState({ selectedRunId: null });
  useRunCardStore.setState({ expanded: {} });
  server.use(getGetRunMockHandler(aSavedRun()));
});

describe('RunCard', () => {
  it('shows a Step without an end as running while the Run streams', () => {
    renderCard({ live: aRun(null), isStreaming: true });

    expect(stepStates()).toEqual(['Completed', 'Running']);
    expect(screen.getByText('running')).toBeInTheDocument();
    expect(screen.getByText('analyst')).toBeInTheDocument();
    expect(screen.queryByText('language')).not.toBeInTheDocument();
  });

  it('shows a Step cut short by a cancelled Run as not finished, under the end status', async () => {
    renderCard({ live: aRun('cancelled') });
    await userEvent.click(await toggle());

    expect(stepStates()).toEqual(['Completed', stepUnfinished]);
    expect(screen.getByText('cancelled')).toBeInTheDocument();
  });

  it('names no status for a Run whose stream ended without one', () => {
    renderCard({ live: aRun(null) });

    expect(screen.queryByText('running')).not.toBeInTheDocument();
  });

  it('draws a saved Run collapsed to its status, Step count and duration', async () => {
    renderCard();

    const card = await screen.findByRole('button', { name: /^Run\s*partial\s*9 Steps in 41\.2s$/ });
    expect(card).toHaveAttribute('aria-pressed', 'false');
    expect(screen.queryByRole('region', { name: 'Intake' })).not.toBeInTheDocument();
  });

  it('expands a saved Run in place from the chevron, without selecting it', async () => {
    renderCard();
    await userEvent.click(await toggle());

    expect(rowsOf('Turn 2')).toEqual([
      'Planning the workorchestrator2.9s: Completed',
      'Analysinganalyst5.5s: Completed',
      'ReviewingcriticFailed: Failed',
    ]);
    expect(useInspectorStore.getState().selectedRunId).toBeNull();

    await userEvent.click(await toggle());

    expect(screen.queryByRole('region', { name: 'Intake' })).not.toBeInTheDocument();
  });

  it('lists the Steps of a saved Run labelled and grouped, a retried one once', async () => {
    server.use(
      getGetRunMockHandler(
        aSavedRun({
          status: 'completed',
          steps: [
            aSavedStep('language', 'intake', 'language', 1),
            aSavedStep('plan-1', 'orchestrator', 'orchestrator', 2, { turn: 1, attempt: 2 }),
          ],
        }),
      ),
    );
    renderCard();
    await userEvent.click(await toggle());

    expect(rowsOf('Intake')).toEqual(['Detecting the language1.0s: Completed']);
    expect(rowsOf('Turn 1')).toEqual(['Planning the workorchestrator2.0s: Completed']);
    expect(screen.queryByRole('note')).not.toBeInTheDocument();
  });

  it('opens the Inspector on the Run from the collapsed card', async () => {
    renderCard();
    await userEvent.click(await screen.findByRole('button', { name: /^Run/ }));

    expect(useInspectorStore.getState().selectedRunId).toBe(RUN_ID);
    expect(usePanelStore.getState().rightOpen).toBe(true);
    expect(await screen.findByRole('button', { name: /^Run/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('is open while the Run streams and collapses once it ends', () => {
    const { rerender } = renderCard({ live: aRun(null), isStreaming: true });
    expect(screen.getAllByRole('listitem')).toHaveLength(2);

    rerender(<RunCard runId={RUN_ID} live={aRun('completed')} />);

    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
    expect(screen.getByText('completed')).toBeInTheDocument();
  });

  it('keeps a choice the User made while the Run streams', async () => {
    const { rerender } = renderCard({ live: aRun(null), isStreaming: true });
    await userEvent.click(await toggle());
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);

    rerender(<RunCard runId={RUN_ID} live={aRun(null)} isStreaming />);

    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
  });

  it('shows a cancelled Run with no Steps as its card and the reason it stopped', async () => {
    renderCard({ live: { status: 'cancelled', steps: [] } });
    await userEvent.click(await toggle());

    expect(screen.getByText('cancelled')).toBeInTheDocument();
    expect(screen.getByRole('note')).toHaveTextContent(end.cancelledReason);
  });

  it.each([
    ['failed', `${end.failedTitle} ${end.failedFallback}`],
    ['cancelled', `${end.cancelledTitle} ${end.cancelledReason}`],
  ] as const)('states why a %s Run ended while still collapsed', async (status, reason) => {
    server.use(getGetRunMockHandler(aSavedRun({ status, steps: [] })));
    renderCard();

    expect(await screen.findByRole('note')).toHaveTextContent(reason);
    expect(await toggle()).toHaveAttribute('aria-expanded', 'false');
  });

  it('leaves the reason a partial Run ended early to the answer below it', async () => {
    renderCard();
    await userEvent.click(await toggle());

    expect(rowsOf('Answer')).toHaveLength(1);
    expect(screen.queryByRole('note')).not.toBeInTheDocument();
  });

  it('times the Run and its finished Steps from the saved Run while it streams', async () => {
    const startedAt = new Date(Date.now() - 26_000).toISOString();
    const finished = aSavedStep('s1', 'intake', 'language', 0.8);
    server.use(
      getGetRunMockHandler(
        aSavedRun({ status: 'running', startedAt, finishedAt: null, steps: [finished] }),
      ),
    );
    renderCard({ live: aRun(null), isStreaming: true });

    expect(await screen.findByRole('button', { name: /^Run\s*running\s*Turn 1$/ })).toBeVisible();
    expect(await screen.findByText(/^, 0:2\d$/)).toBeInTheDocument();
    expect(rowsOf('Intake')).toEqual(['Detecting the language0.8s: Completed']);
    expect(rowsOf('Turn 1')).toEqual(['Analysinganalyst: Running']);
  });

  it('shows a waiting Run by how many Steps it has done, and still selects it', async () => {
    renderCard({ stepsDone: 4 });

    await userEvent.click(
      await screen.findByRole('button', { name: /^Run\s*Waiting for you\s*4 Steps done$/ }),
    );

    expect(useInspectorStore.getState().selectedRunId).toBe(RUN_ID);
  });

  it('still opens the Inspector when the Run could not be loaded', async () => {
    server.use(mockApiError('get', API_ROUTE.run, 500));
    renderCard();

    await userEvent.click(await screen.findByRole('button', { name: 'Run' }));

    expect(useInspectorStore.getState().selectedRunId).toBe(RUN_ID);
  });
});
