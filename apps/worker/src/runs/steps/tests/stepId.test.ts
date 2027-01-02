import { describe, expect, it } from 'vitest';
import {
  agentStepId,
  delegateStepId,
  questionMessageId,
  timeoutStreamId,
  toolStepId,
  turnStepId,
} from '@worker/runs/steps/stepId';

const RUN = '11111111-1111-4111-8111-111111111111';

describe('Step ids', () => {
  it('is stable for the same Run and key, so a re-run finds its row', () => {
    expect(delegateStepId(RUN, 'call_1')).toBe(delegateStepId(RUN, 'call_1'));
  });

  it('differs by Run, kind and key', () => {
    const ids = [
      delegateStepId(RUN, 'call_1'),
      delegateStepId(RUN, 'call_2'),
      toolStepId(RUN, 'call_1'),
      turnStepId(RUN, 1),
      questionMessageId(RUN, 'call_1'),
      timeoutStreamId(RUN),
      agentStepId(RUN, 'intake', 'language'),
      delegateStepId('22222222-2222-4222-8222-222222222222', 'call_1'),
    ];

    expect(new Set(ids).size).toBe(ids.length);
  });

  it('is a UUID, as the Step and Message ids are', () => {
    expect(delegateStepId(RUN, 'call_1')).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
  });

  it('keeps the ids of Runs already in flight', () => {
    expect(delegateStepId(RUN, 'call_1')).toBe(agentStepId(RUN, 'delegate', 'call_1'));
    expect(turnStepId(RUN, 2)).toBe(agentStepId(RUN, 'orchestrator', 'turn:2'));
  });
});
