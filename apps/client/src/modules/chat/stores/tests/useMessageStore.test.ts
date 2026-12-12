import { beforeEach, describe, expect, it } from 'vitest';
import { useMessageStore } from '@/modules/chat/stores/useMessageStore';
import { useModelStore } from '@/modules/chat/stores/useModelStore';

beforeEach(() => {
  useMessageStore.setState({ message: '' });
  useModelStore.setState({ selectedModel: 'gpt-4o-mini' });
});

describe('useMessageStore', () => {
  it('starts empty', () => {
    expect(useMessageStore.getState().message).toBe('');
  });

  it('stores the value it is given', () => {
    useMessageStore.getState().setMessage('hello');

    expect(useMessageStore.getState().message).toBe('hello');
  });

  it('can be cleared', () => {
    useMessageStore.getState().setMessage('hello');
    useMessageStore.getState().setMessage('');

    expect(useMessageStore.getState().message).toBe('');
  });
});
