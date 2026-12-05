import { describe, expect, it } from 'vitest';
import type { ChatMessage } from '@/modules/chat/types/types';
import { applyRunEvent } from '@/modules/chat/streaming/runProgress';

const reply: ChatMessage = { id: 'a1', role: 'assistant', content: '' };
const started = {
  stepId: 's1',
  attempt: 1,
  phase: 'intake',
  agent: 'language',
  label: 'Detecting',
  turn: 0,
  parentStepId: null,
} as const;

describe('applyRunEvent', () => {
  it('ignores a Step finishing that never started', () => {
    expect(applyRunEvent(reply, { type: 'step-finished', stepId: 's9', status: 'completed' })).toBe(
      reply,
    );
  });

  it('keeps the answer when a Step other than the Output Step runs again', () => {
    const first = applyRunEvent(
      { ...reply, content: 'so far' },
      { type: 'step-started', ...started },
    );

    const again = applyRunEvent(first, { type: 'step-started', ...started, attempt: 2 });

    expect(again.content).toBe('so far');
    expect(again.run?.steps).toEqual([
      {
        id: 's1',
        attempt: 2,
        phase: 'intake',
        name: 'language',
        turn: 0,
        parentStepId: null,
        status: 'running',
      },
    ]);
  });
});
