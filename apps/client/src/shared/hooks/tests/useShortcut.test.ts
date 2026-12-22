import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useShortcut } from '@/shared/hooks/useShortcut';

const press = (key: string, modifiers: Partial<KeyboardEventInit> = {}) => {
  const event = new KeyboardEvent('keydown', { key, cancelable: true, ...modifiers });
  act(() => {
    document.dispatchEvent(event);
  });
  return event;
};

const listen = (shortcut: { key: string; shift?: boolean }) => {
  const callback = vi.fn();
  renderHook(() => useShortcut(shortcut, callback));
  return callback;
};

describe('useShortcut', () => {
  it.each([
    ['Ctrl', 'k', { ctrlKey: true }],
    ['Cmd, so it works on macOS', 'k', { metaKey: true }],
    ['either case of the key', 'K', { ctrlKey: true }],
  ])('fires on %s', (_label, key, modifiers) => {
    const callback = listen({ key: 'k' });

    const event = press(key, modifiers);

    expect(callback).toHaveBeenCalledTimes(1);
    expect(event.defaultPrevented).toBe(true);
  });

  it.each([
    ['without the modifier', 'k', {}],
    ['on another key', 'j', { ctrlKey: true }],
    ['with Alt held', 'k', { ctrlKey: true, altKey: true }],
    ['with Shift held', 'k', { ctrlKey: true, shiftKey: true }],
  ])('stays quiet %s', (_label, key, modifiers) => {
    const callback = listen({ key: 'k' });

    const event = press(key, modifiers);

    expect(callback).not.toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(false);
  });

  it('honours a required shift modifier', () => {
    const callback = listen({ key: 'k', shift: true });

    press('k', { ctrlKey: true });
    expect(callback).not.toHaveBeenCalled();

    press('K', { ctrlKey: true, shiftKey: true });
    expect(callback).toHaveBeenCalledTimes(1);
  });
});
