import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useNow } from '@/shared/hooks/useNow';

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-10-27T21:00:10Z'));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useNow', () => {
  it('rounds to the tick and moves on at the default 30 seconds', () => {
    const { result } = renderHook(() => useNow());
    const first = result.current;

    expect(first % 30_000).toBe(0);

    act(() => {
      vi.advanceTimersByTime(30_000);
    });

    expect(result.current).toBe(first + 30_000);
  });

  it('ticks as often as asked', () => {
    const { result } = renderHook(() => useNow(1000));
    const first = result.current;

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(result.current).toBe(first + 1000);
  });
});
