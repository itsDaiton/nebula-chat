import { AppError } from '@nebula-chat/errors';
import { describe, expect, it } from 'vitest';
import { messageForCode } from '@/modules/settings/utils/messageForCode';

describe('messageForCode', () => {
  const table = { Forbidden: 'no', TooManyRequests: 'slow' };

  it('returns the copy for the error code', () => {
    expect(messageForCode(new AppError('Forbidden', 'x'), table, 'fallback')).toBe('no');
  });

  it('falls back for an unlisted code or a plain error', () => {
    expect(messageForCode(new AppError('Internal', 'x'), table, 'fallback')).toBe('fallback');
    expect(messageForCode(new Error('x'), table, 'fallback')).toBe('fallback');
  });
});
