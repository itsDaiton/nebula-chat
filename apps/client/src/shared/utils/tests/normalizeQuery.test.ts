import { describe, expect, it } from 'vitest';
import { normalizeQuery } from '@/shared/utils/normalizeQuery';

describe('normalizeQuery', () => {
  it('trims and lowercases', () => {
    expect(normalizeQuery('  New Chat ')).toBe('new chat');
  });
});
