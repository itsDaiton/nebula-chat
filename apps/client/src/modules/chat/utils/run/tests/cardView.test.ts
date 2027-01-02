import { describe, expect, it } from 'vitest';
import { runCardView } from '@/modules/chat/utils/run/cardView';
import { aRun } from '@/test/runs';

describe('runCardView', () => {
  it('prefers the live Run over the saved one', () => {
    const view = runCardView({
      live: { status: null, steps: [] },
      saved: aRun(),
      isStreaming: true,
    });

    expect(view.run).toEqual({ status: null, steps: [], brief: aRun().brief });
    expect(view.status).toBe('running');
    expect(view.summary).toBe('');
  });

  it('takes the end of a Run cancelled while it waited from the saved Run', () => {
    const view = runCardView({
      live: { status: null, steps: [] },
      saved: { ...aRun(), status: 'cancelled' },
      isStreaming: false,
    });

    expect(view.status).toBe('cancelled');
  });

  it('summarises a saved Run by its Step count and duration', () => {
    const view = runCardView({ saved: aRun(), isStreaming: false });

    expect(view.status).toBe('partial');
    expect(view.summary).toBe('9 Steps in 41.2s');
  });

  it('takes no times from a saved attempt the live Run has moved past', () => {
    const streamed = {
      id: 'language',
      attempt: 2,
      phase: 'intake' as const,
      name: 'language',
      status: 'running' as const,
      turn: 0,
      parentStepId: null,
    };

    const view = runCardView({
      live: { status: null, steps: [streamed] },
      saved: aRun(),
      isStreaming: true,
    });

    expect(view.run?.steps).toEqual([streamed]);
  });

  it('has nothing before either Run has arrived', () => {
    expect(runCardView({ isStreaming: false })).toMatchObject({
      run: null,
      status: null,
      summary: '',
    });
  });
});
