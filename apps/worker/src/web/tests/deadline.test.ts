import { describe, expect, it } from 'vitest';
import { withTimeoutSignal } from '@worker/web/deadline';

describe('withTimeoutSignal', () => {
  it('is the deadline itself without a parent', () => {
    const { signal, deadline } = withTimeoutSignal(1_000, undefined);
    expect(signal).toBe(deadline);
  });

  it('aborts with the parent, leaving the deadline unspent', () => {
    const parent = new AbortController();
    const { signal, deadline } = withTimeoutSignal(60_000, parent.signal);
    parent.abort();
    expect(signal.aborted).toBe(true);
    expect(deadline.aborted).toBe(false);
  });

  it('aborts when the deadline passes', async () => {
    const { signal, deadline } = withTimeoutSignal(5, new AbortController().signal);
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(signal.aborted).toBe(true);
    expect(deadline.aborted).toBe(true);
  });
});
