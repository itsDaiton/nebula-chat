import { describe, expect, it } from 'vitest';
import { levelFor } from '@/modules/chat/utils/composer/contextLevel';

describe('levelFor', () => {
  it.each([
    [0, 'normal'],
    [69, 'normal'],
    [70, 'warning'],
    [89, 'warning'],
    [90, 'critical'],
    [100, 'critical'],
  ] as const)('reads %i%% as %s', (percent, level) => {
    expect(levelFor(percent)).toBe(level);
  });
});
