import { describe, expect, it, vi } from 'vitest';
import { currentOS } from '@/shared/utils/currentOS';

describe('currentOS', () => {
  it.each([
    ['MacIntel', 'mac'],
    ['iPhone', 'mac'],
    ['Win32', 'windows'],
    ['Linux x86_64', 'windows'],
  ])('maps platform %s to %s', (platform, expected) => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(platform);

    expect(currentOS()).toBe(expected);
  });
});
