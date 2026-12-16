import { describe, expect, it } from 'vitest';
import { runJobOptions } from '../runJob';

describe('runJobOptions', () => {
  it('has BullMQ retry with exponential backoff, so a crashed Run resumes', () => {
    expect(runJobOptions({ attempts: 4, backoffMs: 2_000 })).toEqual({
      attempts: 4,
      backoff: { type: 'exponential', delay: 2_000 },
    });
  });
});
