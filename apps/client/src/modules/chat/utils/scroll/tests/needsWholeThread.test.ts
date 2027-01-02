import { describe, expect, it } from 'vitest';
import { needsWholeThread } from '@/modules/chat/utils/scroll/needsWholeThread';

const press = (init: KeyboardEventInit, tag = 'div') => {
  const event = new KeyboardEvent('keydown', init);
  document.createElement(tag).dispatchEvent(event);
  return needsWholeThread(event);
};

describe('needsWholeThread', () => {
  it.each([
    { key: 'f', ctrlKey: true },
    { key: 'F', metaKey: true },
    { key: 'a', ctrlKey: true },
    { key: 'Home' },
    { key: 'ArrowUp', metaKey: true },
  ])('is true for $key', (init) => {
    expect(press(init)).toBe(true);
  });

  it.each([{ key: 'f' }, { key: 'a' }, { key: 'ArrowUp' }, { key: 'PageUp' }])(
    'is false for a plain $key',
    (init) => {
      expect(press(init)).toBe(false);
    },
  );

  it('leaves the composer its own keys, but not find in page', () => {
    expect(press({ key: 'Home' }, 'textarea')).toBe(false);
    expect(press({ key: 'a', ctrlKey: true }, 'textarea')).toBe(false);
    expect(press({ key: 'f', ctrlKey: true }, 'textarea')).toBe(true);
  });
});
