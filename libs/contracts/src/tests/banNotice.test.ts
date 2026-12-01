import { describe, expect, it } from 'vitest';
import { formatBanNotice, parseBanNotice } from '../banNotice';

describe('ban notice', () => {
  it('writes the reason and the end', () => {
    expect(formatBanNotice('Spam', new Date('2026-12-01T10:00:00.000Z'))).toBe(
      'You have been banned. Reason: Spam. The ban ends 2026-12-01T10:00:00.000Z.',
    );
  });

  it('says so when there is no reason or no end', () => {
    expect(formatBanNotice(null, null)).toBe(
      'You have been banned. Reason: No reason. The ban has no end.',
    );
  });

  it.each([
    [
      'a reason and an end',
      'Spam',
      new Date('2026-12-01T10:00:00.000Z'),
      'Spam',
      '2026-12-01T10:00:00.000Z',
    ],
    ['a reason with a full stop inside', 'Spam. Twice', null, 'Spam. Twice', null],
    ['no reason', null, null, '', null],
  ])('reads back %s', (_case, reason, expires, expectedReason, until) => {
    expect(parseBanNotice(formatBanNotice(reason, expires))).toEqual({
      reason: expectedReason,
      until,
    });
  });

  it('reads an unrelated message as no reason and no end', () => {
    expect(parseBanNotice('Something else')).toEqual({ reason: '', until: null });
  });
});
