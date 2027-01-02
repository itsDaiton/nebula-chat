import { describe, expect, it } from 'vitest';
import { mapSavedRun } from '@/modules/chat/utils/run/mapSaved';
import { aRun, aStep } from '@/test/runs';

describe('mapSavedRun', () => {
  it('keeps each Step with its turn, parent, attempt and error', () => {
    const { steps } = mapSavedRun(
      aRun({
        steps: [
          aStep('plan-1', 'orchestrator', 'orchestrator', 2, { turn: 1, attempt: 2 }),
          aStep('critic-1', 'delegate', 'critic', 3, {
            turn: 1,
            parentStepId: 'plan-1',
            status: 'failed',
            error: { success: false, error: 'Internal', message: 'timed out' },
          }),
        ],
      }),
    );

    expect(steps).toMatchObject([
      { id: 'plan-1', name: 'orchestrator', turn: 1, attempt: 2, parentStepId: null },
      {
        id: 'critic-1',
        name: 'critic',
        status: 'failed',
        parentStepId: 'plan-1',
        error: { message: 'timed out' },
      },
    ]);
  });

  it.each(['completed', 'partial', 'failed', 'cancelled'] as const)('ends as %s', (status) => {
    expect(mapSavedRun(aRun({ status })).status).toBe(status);
  });

  it.each(['queued', 'running', 'waiting'] as const)('has no end while %s', (status) => {
    expect(mapSavedRun(aRun({ status })).status).toBeNull();
  });
});
