import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSecondsLeft } from '@/modules/device/hooks/useSecondsLeft';

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-10-27T21:00:00Z'));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useSecondsLeft', () => {
  it('counts down each second and stops at zero', () => {
    const { result } = renderHook(() => useSecondsLeft('2026-10-27T21:00:03Z'));

    expect(result.current).toBe(3);

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(result.current).toBe(1);

    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(result.current).toBe(0);
  });

  it('is zero without an expiry', () => {
    const { result } = renderHook(() => useSecondsLeft(undefined));

    expect(result.current).toBe(0);
  });
});
