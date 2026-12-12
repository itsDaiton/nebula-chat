import { describe, expect, it } from 'vitest';
import { createToggleStore } from '@/shared/stores/createToggleStore';

describe('createToggleStore', () => {
  it('starts closed', () => {
    expect(createToggleStore().getState().isOpen).toBe(false);
  });

  it('opens and closes, and opening twice stays open', () => {
    const store = createToggleStore();

    store.getState().open();
    store.getState().open();
    expect(store.getState().isOpen).toBe(true);

    store.getState().close();
    expect(store.getState().isOpen).toBe(false);
  });

  it('toggles', () => {
    const store = createToggleStore();

    store.getState().toggle();
    expect(store.getState().isOpen).toBe(true);

    store.getState().toggle();
    expect(store.getState().isOpen).toBe(false);
  });

  it('keeps one store apart from another', () => {
    const first = createToggleStore();
    const second = createToggleStore();

    first.getState().open();

    expect(second.getState().isOpen).toBe(false);
  });
});
