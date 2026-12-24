import { getModel } from '@nebula-chat/contracts';
import { describe, expect, it } from 'vitest';
import { useModelStore } from '@/modules/chat/stores/useModelStore';

describe('useModelStore', () => {
  it('starts on a Model that can still be called', () => {
    expect(getModel(useModelStore.getInitialState().selectedModel).retired).toBe(false);
  });
});
