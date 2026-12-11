import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useHoveredDay } from '@/modules/admin/usage/hooks/useHoveredDay';
import { useUsageHoverStore } from '@/modules/admin/usage/stores/useUsageHoverStore';

const days = ['2026-10-01', '2026-10-02', '2026-10-03'];

describe('useHoveredDay', () => {
  beforeEach(() => useUsageHoverStore.setState({ day: null }));

  it('falls back to the latest day while nothing is hovered', () => {
    const { result } = renderHook(() => useHoveredDay(days));
    expect(result.current).toMatchObject({ hoverIndex: null, dayIndex: 2, day: '2026-10-03' });
  });

  it('follows the hovered day and clears it again', () => {
    const { result } = renderHook(() => useHoveredDay(days));
    act(() => result.current.setHoverIndex(0));
    expect(result.current).toMatchObject({ hoverIndex: 0, dayIndex: 0, day: '2026-10-01' });
    act(() => result.current.setHoverIndex(null));
    expect(result.current.day).toBe('2026-10-03');
  });

  it('ignores a hovered day the series no longer has', () => {
    useUsageHoverStore.setState({ day: '2020-01-01' });
    const { result } = renderHook(() => useHoveredDay(days));
    expect(result.current.day).toBe('2026-10-03');
  });

  it('has no day before the series loads', () => {
    const { result } = renderHook(() => useHoveredDay(undefined));
    expect(result.current.day).toBeNull();
  });
});
