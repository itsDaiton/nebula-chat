import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getGetAdminOperationsMockHandler } from '@/libs/api/generated/admin/admin.msw';
import type { Operations } from '@/libs/api/generated/model/operations';
import { resources } from '@/resources';
import { setUpAdminPageTests } from '@/modules/admin/shared/tests/adminPage';
import { API_ROUTE, mockApiError } from '@/test/api';
import { server } from '@/test/msw';
import { renderRoute } from '@/test/renderRoute';

const text = resources.admin.operations;
const NOW = new Date('2026-10-27T21:42:05Z');

const RUN_ID = '55555555-5555-4555-8555-555555555555';

const operations: Operations = {
  worker: { status: 'answering', instances: 1 },
  queues: [
    { name: 'direct-replies', waiting: 2, active: 1, delayed: 0, failed: 3 },
    { name: 'runs', waiting: 1, active: 1, delayed: 0, failed: 4 },
    { name: 'clarifying-question-timeout', waiting: 0, active: 0, delayed: 1, failed: 0 },
  ],
  failedJobs: [
    {
      id: '12',
      queue: 'runs',
      failedAt: '2026-10-27T19:04:00Z',
      attemptsMade: 3,
      error: 'ModelTimeout: the Orchestrator did not answer',
      runId: RUN_ID,
    },
    {
      id: '40',
      queue: 'direct-replies',
      failedAt: '2026-10-27T16:22:00Z',
      attemptsMade: 3,
      error: 'ProviderRateLimited: 429 from openai',
      runId: null,
    },
  ],
};

/** Serves the operations readout and counts the reads. */
const serveOperations = (body: Operations = operations) => {
  const reads = { count: 0 };
  server.use(
    getGetAdminOperationsMockHandler(() => {
      reads.count += 1;
      return body;
    }),
  );
  return reads;
};

setUpAdminPageTests();

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('Operations page', () => {
  const tile = (label: string) => screen.findByRole('region', { name: label });

  it('shows the worker, waiting and failed tiles from the queue counts', async () => {
    serveOperations();
    await renderRoute('/admin/operations');

    const workerTile = await tile(text.tiles.worker);
    expect(within(workerTile).getByText(text.worker.answering)).toBeInTheDocument();
    expect(within(workerTile).getByText(text.worker.instances(1))).toBeInTheDocument();
    expect(within(await tile(text.tiles.waiting)).getByText('3')).toBeInTheDocument();
    expect(within(await tile(text.tiles.failed)).getByText('7')).toBeInTheDocument();
  });

  it('breaks the waiting and failed jobs down per queue, leaving out the empty ones', async () => {
    serveOperations({
      ...operations,
      queues: operations.queues.map((queue) => ({ ...queue, waiting: 0 })),
    });
    await renderRoute('/admin/operations');

    expect(
      within(await tile(text.tiles.failed)).getByText('3 direct-replies, 4 runs'),
    ).toBeInTheDocument();
    expect(
      within(await tile(text.tiles.waiting)).getByText(text.breakdown.none),
    ).toBeInTheDocument();
  });

  it('lists each queue’s counts, with the note that they are what Redis holds now', async () => {
    serveOperations();
    await renderRoute('/admin/operations');

    const queues = await screen.findByRole('table', { name: text.queues.title });
    expect(
      within(queues)
        .getAllByRole('row')
        .slice(1)
        .map((row) => row.textContent),
    ).toEqual(['direct-replies2103', 'runs1104', 'clarifying-question-timeout0010']);
    expect(screen.getByText(text.queues.note)).toBeInTheDocument();
  });

  it('shows a worker that is not answering as a state', async () => {
    serveOperations({ ...operations, worker: { status: 'not_answering', instances: 0 } });
    await renderRoute('/admin/operations');

    const workerTile = await tile(text.tiles.worker);
    expect(within(workerTile).getByText(text.worker.notAnswering)).toBeInTheDocument();
    expect(within(workerTile).getByText(text.worker.instances(0))).toBeInTheDocument();
  });

  it('links a failed job to its Run, and gives a job without one a dash', async () => {
    serveOperations();
    await renderRoute('/admin/operations');

    const failed = await screen.findByRole('table', { name: text.failedJobs.title });
    const [runJob, replyJob] = within(failed).getAllByRole('row').slice(1);
    expect(runJob).toHaveTextContent(/runs.*3.*ModelTimeout: the Orchestrator did not answer/);
    expect(within(runJob!).getByRole('link', { name: text.failedJobs.openRun })).toHaveAttribute(
      'href',
      `/admin/runs?selected=${RUN_ID}`,
    );
    expect(replyJob).toHaveTextContent(/direct-replies.*3.*ProviderRateLimited.*—/);
    expect(within(replyJob!).queryByRole('link')).not.toBeInTheDocument();
  });

  it('shows tile skeletons while the readout loads', async () => {
    let release: () => void = () => undefined;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    server.use(
      getGetAdminOperationsMockHandler(async () => {
        await held;
        return operations;
      }),
    );
    await renderRoute('/admin/operations');

    expect(await screen.findByRole('status', { name: text.loading })).toBeInTheDocument();
    release();
    await tile(text.tiles.worker);
    expect(screen.queryByRole('status', { name: text.loading })).not.toBeInTheDocument();
  });

  it('says when there are no failed jobs', async () => {
    serveOperations({ ...operations, failedJobs: [] });
    await renderRoute('/admin/operations');

    expect(await screen.findByText(text.failedJobs.empty)).toBeInTheDocument();
  });

  it('reads the readout again on Refresh, and never on its own', async () => {
    const reads = serveOperations();
    await renderRoute('/admin/operations');
    await tile(text.tiles.worker);
    expect(reads.count).toBe(1);

    await userEvent.click(screen.getByRole('button', { name: text.refresh }));

    await waitFor(() => expect(reads.count).toBe(2));
    expect(screen.getByText(text.updated('21:42:05'))).toBeInTheDocument();
  });

  it('shows the readout as unavailable when Redis does not answer', async () => {
    server.use(
      mockApiError('get', API_ROUTE.adminOperations, 503, {
        success: false,
        error: 'Unavailable',
        message: 'Redis did not answer, so the queues cannot be read.',
      }),
    );
    await renderRoute('/admin/operations');

    expect(await screen.findByText(text.unavailable)).toBeInTheDocument();
    expect(screen.queryByRole('table', { name: text.queues.title })).not.toBeInTheDocument();
  });
});
