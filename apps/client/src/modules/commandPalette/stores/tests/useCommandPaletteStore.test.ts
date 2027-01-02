import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useCommandPaletteStore } from '@/modules/commandPalette/stores/useCommandPaletteStore';

beforeEach(() => {
  vi.useFakeTimers();
  useCommandPaletteStore.getState().clearQuery();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useCommandPaletteStore', () => {
  it('debounces the query and clears it', () => {
    const { setQuery, clearQuery } = useCommandPaletteStore.getState();

    setQuery('ru');
    setQuery('run');
    expect(useCommandPaletteStore.getState().debouncedQuery).toBe('');
    vi.advanceTimersByTime(300);
    expect(useCommandPaletteStore.getState().debouncedQuery).toBe('run');

    setQuery('runs');
    clearQuery();
    vi.advanceTimersByTime(300);
    expect(useCommandPaletteStore.getState()).toMatchObject({ query: '', debouncedQuery: '' });
  });
});
