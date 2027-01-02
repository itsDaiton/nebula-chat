import { beforeEach, describe, expect, it } from 'vitest';
import { usePaletteStore } from '@/shared/stores/usePaletteStore';
import type { PaletteAction } from '@/shared/types/types';

const anAction = (id: string): PaletteAction => ({
  id,
  group: 'Actions',
  label: id,
  icon: null,
  perform: () => {},
});

beforeEach(() => {
  usePaletteStore.setState({ actions: [] });
});

describe('usePaletteStore', () => {
  it('registers actions and removes only those on unregister', () => {
    const { register } = usePaletteStore.getState();
    const unregisterA = register([anAction('a')]);
    register([anAction('b')]);

    unregisterA();

    expect(usePaletteStore.getState().actions.map((a) => a.id)).toEqual(['b']);
  });

  it('replaces an action registered again under the same id', () => {
    const { register } = usePaletteStore.getState();
    register([anAction('a')]);
    register([{ ...anAction('a'), label: 'renamed' }]);

    expect(usePaletteStore.getState().actions).toHaveLength(1);
    expect(usePaletteStore.getState().actions[0]?.label).toBe('renamed');
  });
});
