import { describe, expect, it } from 'vitest';
import { runCardView } from '@/modules/chat/utils/runCardView';
import { aRun } from '@/test/runs';

describe('runCardView', () => {
  it('prefers the live Run over the saved one', () => {
    const view = runCardView({
      live: { status: null, steps: [] },
      saved: aRun(),
      isStreaming: true,
    });

    expect(view.run).toEqual({ status: null, steps: [] });
    expect(view.status).toBe('running');
    expect(view.summary).toBe('');
  });

  it('summarises a saved Run by its Step count and duration', () => {
    const view = runCardView({ saved: aRun(), isStreaming: false });

    expect(view.status).toBe('partial');
    expect(view.summary).toBe('9 Steps · 41.2s');
    expect(view.hasTurns).toBe(true);
  });

  it('has nothing before either Run has arrived', () => {
    expect(runCardView({ isStreaming: false })).toMatchObject({
      run: null,
      status: null,
      groups: [],
      hasTurns: false,
      summary: '',
    });
  });
});
