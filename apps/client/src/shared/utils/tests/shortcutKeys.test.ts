import { describe, expect, it } from 'vitest';
import { SHORTCUTS } from '@/shared/config/shortcuts';
import { shortcutKeys } from '@/shared/utils/shortcutKeys';

describe('shortcutKeys', () => {
  it('upper-cases the key and puts the shift cap before it', () => {
    expect(shortcutKeys({ key: 'e' })).toEqual(['E']);
    expect(shortcutKeys({ key: 'y', shift: true })).toEqual(['⇧', 'Y']);
  });

  it('never gives two actions the same chord', () => {
    const chords = Object.values(SHORTCUTS).map((shortcut) => shortcutKeys(shortcut).join(' '));
    expect(new Set(chords).size).toBe(chords.length);
  });
});
