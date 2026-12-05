import { describe, expect, it } from 'vitest';
import { endStatusOf } from '@worker/runs/runStatus';

type State = Parameters<typeof endStatusOf>[0];

const clean: State = { missing: [], failedDelegates: [], ending: 'handoff' };

describe('endStatusOf', () => {
  it('completes a Run whose every part did its work', () => {
    expect(endStatusOf(clean, false)).toBe('completed');
  });

  it.each([
    ['an Intake Agent failed', { ...clean, missing: ['language'] }],
    ['a delegate failed', { ...clean, failedDelegates: ['researcher'] }],
    ['the loop hit its turn cap', { ...clean, ending: 'turn-cap' }],
    ['the loop ran out of budget', { ...clean, ending: 'budget' }],
  ] satisfies [string, State][])('ends partial when %s', (_, state) => {
    expect(endStatusOf(state, false)).toBe('partial');
  });

  it('ends partial when the wait for an answer ran out', () => {
    expect(endStatusOf(clean, true)).toBe('partial');
  });
});
