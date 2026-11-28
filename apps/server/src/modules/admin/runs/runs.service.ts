import { adminRunsRepository } from '@server/modules/admin/runs/runs.repository';
import type { ListRunsQuery } from '@server/modules/admin/runs/runs.types';

export const adminRunsService = {
  // Email stays out of the payload; a Run still in flight has no duration yet.
  async listRuns({ limit, cursor, ...filters }: ListRunsQuery) {
    const page = await adminRunsRepository.listRuns(filters, limit, cursor);
    return {
      ...page,
      runs: page.runs.map(({ finishedAt, owner, ...run }) => ({
        ...run,
        durationMs: finishedAt ? finishedAt.getTime() - run.startedAt.getTime() : null,
        owner: { id: owner.id, name: owner.name },
      })),
    };
  },
};
