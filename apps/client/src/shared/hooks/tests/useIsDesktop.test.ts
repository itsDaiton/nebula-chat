import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useIsDesktop } from '@/shared/hooks/useIsDesktop';

const viewport = vi.hoisted(() => ({
  width: 0,
  listeners: new Set<() => void>(),
}));

const resize = (width: number) => {
  viewport.width = width;
  act(() => viewport.listeners.forEach((listener) => listener()));
};

const MIN_WIDTH = /min-width: (\d+)em/;

beforeEach(() => {
  viewport.width = 0;
  viewport.listeners.clear();
  vi.stubGlobal('matchMedia', (query: string) => {
    const minWidth = Number(MIN_WIDTH.exec(query)?.[1]) * 16;
    return {
      get matches() {
        return viewport.width >= minWidth;
      },
      addEventListener: (_: string, listener: () => void) => viewport.listeners.add(listener),
      removeEventListener: (_: string, listener: () => void) => viewport.listeners.delete(listener),
    };
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('useIsDesktop', () => {
  it.each([
    [600, false],
    [1100, true],
  ])('at %i pixels wide is %s', (width, expected) => {
    resize(width);

    const { result } = renderHook(() => useIsDesktop());

    expect(result.current).toBe(expected);
  });

  it('follows the viewport as it is resized', () => {
    resize(600);
    const { result } = renderHook(() => useIsDesktop());

    resize(1400);

    expect(result.current).toBe(true);
  });
});
