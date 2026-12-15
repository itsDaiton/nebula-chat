import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useViewportHeight } from '@/shared/hooks/useViewportHeight';

describe('useViewportHeight', () => {
  it('reports the current viewport height in pixels', () => {
    const { result } = renderHook(() => useViewportHeight());

    expect(result.current).toBe(`${window.innerHeight}px`);
  });

  it('updates when the window resizes', () => {
    const { result } = renderHook(() => useViewportHeight());

    act(() => {
      Object.defineProperty(window, 'innerHeight', { value: 500, configurable: true });
      Object.defineProperty(window, 'visualViewport', { value: null, configurable: true });
      window.dispatchEvent(new Event('resize'));
    });

    expect(result.current).toBe('500px');
  });
});
