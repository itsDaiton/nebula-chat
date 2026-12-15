import { beforeEach, describe, expect, it } from 'vitest';
import { useModelPickerStore } from '@/modules/chat/stores/useModelPickerStore';

beforeEach(() => {
  useModelPickerStore.setState({ isOpen: false, search: '' });
});

describe('useModelPickerStore', () => {
  it('clears the search when it closes', () => {
    useModelPickerStore.setState({ isOpen: true, search: 'gpt' });

    useModelPickerStore.getState().setOpen(false);

    expect(useModelPickerStore.getState()).toMatchObject({ isOpen: false, search: '' });
  });
});
