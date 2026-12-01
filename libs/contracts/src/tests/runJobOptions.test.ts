import { describe, expect, it } from 'vitest';
import { DEFAULT_RUN_JOB_ATTEMPTS, DEFAULT_RUN_JOB_BACKOFF_MS, runJobOptions } from '../runJob';

describe('runJobOptions', () => {
  it('has BullMQ retry with exponential backoff, so a crashed Run resumes', () => {
    expect(runJobOptions({ attempts: 4, backoffMs: 2_000 })).toEqual({
      attempts: 4,
      backoff: { type: 'exponential', delay: 2_000 },
    });
  });

  it('defaults to three tries five seconds apart', () => {
    expect([DEFAULT_RUN_JOB_ATTEMPTS, DEFAULT_RUN_JOB_BACKOFF_MS]).toEqual([3, 5_000]);
  });
});
