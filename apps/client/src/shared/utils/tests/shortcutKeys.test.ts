import { describe, expect, it } from 'vitest';
import { SHORTCUTS } from '@/shared/config/shortcuts';
import { shortcutKeys } from '@/shared/utils/shortcutKeys';

describe('shortcutKeys', () => {
  it('prints a plain chord as its upper-cased key', () => {
    expect(shortcutKeys(SHORTCUTS.newChat)).toEqual(['E']);
    expect(shortcutKeys(SHORTCUTS.settings)).toEqual([',']);
  });

  it('puts the shift cap before the key', () => {
    expect(shortcutKeys(SHORTCUTS.toggleTheme)).toEqual(['⇧', 'Y']);
  });

  it('never gives two actions the same chord', () => {
    const chords = Object.values(SHORTCUTS).map((shortcut) => shortcutKeys(shortcut).join(' '));
    expect(new Set(chords).size).toBe(chords.length);
  });
});
