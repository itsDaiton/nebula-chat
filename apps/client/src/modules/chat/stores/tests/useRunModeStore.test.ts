import { beforeEach, describe, expect, it } from 'vitest';
import { useRunModeStore } from '@/modules/chat/stores/useRunModeStore';

beforeEach(() => {
  useRunModeStore.setState({ isRunMode: false });
});

describe('useRunModeStore', () => {
  it('starts off', () => {
    expect(useRunModeStore.getState().isRunMode).toBe(false);
  });

  it('toggles and resets', () => {
    useRunModeStore.getState().toggleRunMode();
    expect(useRunModeStore.getState().isRunMode).toBe(true);

    useRunModeStore.getState().toggleRunMode();
    expect(useRunModeStore.getState().isRunMode).toBe(false);

    useRunModeStore.getState().toggleRunMode();
    useRunModeStore.getState().resetRunMode();
    expect(useRunModeStore.getState().isRunMode).toBe(false);
  });
});
