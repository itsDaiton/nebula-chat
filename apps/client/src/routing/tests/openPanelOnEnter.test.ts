import { beforeEach, describe, expect, it } from 'vitest';
import { openPanelOnEnter } from '@/routing/openPanelOnEnter';
import { usePanelStore } from '@/shared/stores/usePanelStore';

describe('openPanelOnEnter', () => {
  beforeEach(() => {
    usePanelStore.setState({ rightOpen: false, sheetOpen: false });
  });

  it('opens the right panel when the link names a row', () => {
    openPanelOnEnter('selected')({ search: { selected: 'abc' } });

    expect(usePanelStore.getState()).toMatchObject({ rightOpen: true, sheetOpen: true });
  });

  it('leaves the panel alone when the link names no row', () => {
    openPanelOnEnter('pinned')({ search: { pinned: undefined } });

    expect(usePanelStore.getState()).toMatchObject({ rightOpen: false, sheetOpen: false });
  });
});
