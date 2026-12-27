import { beforeEach, describe, expect, it, vi } from 'vitest';
import { usePanelStore } from '@/shared/stores/usePanelStore';

beforeEach(() => {
  localStorage.clear();
  usePanelStore.setState({ leftOpen: true, rightOpen: true, sheetOpen: false });
});

const state = () => usePanelStore.getState();

describe('usePanelStore', () => {
  it('toggles each side panel on its own', () => {
    state().toggleLeft();
    expect(state()).toMatchObject({ leftOpen: false, rightOpen: true });

    state().toggleRight();
    expect(state()).toMatchObject({ leftOpen: false, rightOpen: false });
  });

  it('persists the panels but not the sheet', () => {
    state().toggleLeft();
    state().toggleSheet();

    expect(JSON.parse(localStorage.getItem('nebula-panels') ?? '{}').state).toEqual({
      leftOpen: false,
      rightOpen: true,
    });
  });

  it('restores the saved panels on rehydrate', async () => {
    usePanelStore.setState({ rightOpen: false });
    localStorage.setItem(
      'nebula-panels',
      JSON.stringify({ state: { leftOpen: false, rightOpen: true }, version: 1 }),
    );

    await usePanelStore.persist.rehydrate();

    expect(state()).toMatchObject({ leftOpen: false, rightOpen: true });
  });

  it('closes the right panel an older version saved as open by default, and keeps the left one', async () => {
    localStorage.setItem(
      'nebula-panels',
      JSON.stringify({ state: { leftOpen: false, rightOpen: true }, version: 0 }),
    );

    await usePanelStore.persist.rehydrate();

    expect(state()).toMatchObject({ leftOpen: false, rightOpen: false });
  });

  it('keeps working when storage throws', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });

    await usePanelStore.persist.rehydrate();
    state().toggleRight();

    expect(state().rightOpen).toBe(false);
    vi.restoreAllMocks();
  });

  it('toggles and closes the sheet', () => {
    state().toggleSheet();
    expect(state().sheetOpen).toBe(true);

    state().closeSheet();
    expect(state().sheetOpen).toBe(false);
  });

  it('opens the Inspector as both the panel and the sheet', () => {
    usePanelStore.setState({ rightOpen: false });

    state().openRight();

    expect(state()).toMatchObject({ rightOpen: true, sheetOpen: true });
  });

  it('opens only the panel with sheet: false, keeping an open sheet', () => {
    usePanelStore.setState({ rightOpen: false, sheetOpen: false });
    state().openRight({ sheet: false });
    expect(state()).toMatchObject({ rightOpen: true, sheetOpen: false });

    usePanelStore.setState({ sheetOpen: true });
    state().openRight({ sheet: false });
    expect(state().sheetOpen).toBe(true);
  });
});
