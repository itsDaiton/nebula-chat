import { describe, expect, it } from 'vitest';
import { runDurationMs } from '@/modules/inspector/utils/runDuration';

describe('runDurationMs', () => {
  it('measures from start to finish', () => {
    expect(
      runDurationMs({
        startedAt: '2026-10-27T21:14:00.000Z',
        finishedAt: '2026-10-27T21:14:41.200Z',
      }),
    ).toBe(41_200);
  });

  it('is unknown while either end is missing', () => {
    expect(runDurationMs({ startedAt: '2026-10-27T21:14:00.000Z', finishedAt: null })).toBeNull();
    expect(runDurationMs({ startedAt: null, finishedAt: '2026-10-27T21:14:41.200Z' })).toBeNull();
  });
});
