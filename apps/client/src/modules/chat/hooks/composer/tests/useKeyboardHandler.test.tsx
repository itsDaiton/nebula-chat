import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useKeyboardHandler } from '@/modules/chat/hooks/composer/useKeyboardHandler';
import { useSearchStore } from '@/shared/stores/search';

const pressKey = (key: string, init: Partial<KeyboardEventInit> = {}, target?: EventTarget) => {
  act(() => {
    const event = new KeyboardEvent('keydown', { key, cancelable: true, bubbles: true, ...init });
    (target ?? globalThis).dispatchEvent(event);
  });
};

beforeEach(() => {
  vi.clearAllMocks();
  useSearchStore.setState({ isOpen: false });
});

describe('useKeyboardHandler', () => {
  const setup = (overrides: Partial<Parameters<typeof useKeyboardHandler>[0]> = {}) => {
    const send = vi.fn();
    const hook = renderHook(() =>
      useKeyboardHandler({
        canSend: true,
        send,
        ...overrides,
      }),
    );
    return { send, ...hook };
  };

  it('sends on Enter when a send is possible', () => {
    const { send } = setup();

    pressKey('Enter');

    expect(send).toHaveBeenCalledTimes(1);
  });

  it('adds a newline on Shift+Enter instead of sending', () => {
    const { send } = setup();

    pressKey('Enter', { shiftKey: true });

    expect(send).not.toHaveBeenCalled();
  });

  it('leaves Enter on a focused button to that button', () => {
    const { send } = setup();
    const button = document.createElement('button');
    document.body.appendChild(button);

    pressKey('Enter', {}, button);

    expect(send).not.toHaveBeenCalled();
    button.remove();
  });

  it('does not send while an IME composition is confirming', () => {
    const { send } = setup();

    pressKey('Enter', { isComposing: true });

    expect(send).not.toHaveBeenCalled();
  });

  it('leaves Enter alone while nothing can be sent', () => {
    const { send } = setup({ canSend: false });

    pressKey('Enter');

    expect(send).not.toHaveBeenCalled();
  });

  it('focuses the input when the user starts typing anywhere on the page', () => {
    const { result } = setup();
    const textarea = document.createElement('textarea');
    document.body.appendChild(textarea);
    result.current.inputRef.current = textarea;
    const focus = vi.spyOn(textarea, 'focus');

    pressKey('a');

    expect(focus).toHaveBeenCalled();
    textarea.remove();
  });

  it('does not steal focus while the search box is open', () => {
    // Set before rendering: the hook reads isSearchOpen through a subscription,
    // so flipping it afterwards would need an act() re-render to be observed.
    useSearchStore.setState({ isOpen: true });
    const { result } = setup();
    const textarea = document.createElement('textarea');
    result.current.inputRef.current = textarea;
    const focus = vi.spyOn(textarea, 'focus');

    pressKey('a');

    expect(focus).not.toHaveBeenCalled();
  });

  it('ignores modifier combinations, so browser shortcuts still work', () => {
    const { result } = setup();
    const textarea = document.createElement('textarea');
    result.current.inputRef.current = textarea;
    const focus = vi.spyOn(textarea, 'focus');

    pressKey('a', { metaKey: true });

    expect(focus).not.toHaveBeenCalled();
  });

  it('does not redirect typing that is already going into an input', () => {
    const { result } = setup();
    const target = document.createElement('input');
    document.body.appendChild(target);
    const textarea = document.createElement('textarea');
    result.current.inputRef.current = textarea;
    const focus = vi.spyOn(textarea, 'focus');

    pressKey('a', {}, target);

    expect(focus).not.toHaveBeenCalled();
    target.remove();
  });
});
