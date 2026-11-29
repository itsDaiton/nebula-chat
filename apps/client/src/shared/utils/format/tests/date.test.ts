import { describe, expect, it } from 'vitest';
import {
  formatClockTime,
  formatDate,
  formatDateTime,
  formatDay,
  formatTimestamp,
  formatTimestampFull,
  formatUtcDate,
  formatUtcDay,
} from '@/shared/utils/format/date';

describe('date formats', () => {
  it('print en-GB, day first, in the viewer time zone', () => {
    expect(formatDay('2026-10-21T10:00:00Z')).toBe('21 Oct');
    expect(formatDate('2026-10-21T10:00:00Z')).toBe('21 Oct 2026');
    expect(formatDateTime('2026-10-25T09:14:00Z')).toMatch(/^25 Oct, \d{2}:\d{2}$/);
    expect(formatTimestamp('2026-10-27T21:02:11Z')).toMatch(/^27 Oct \d{2}:\d{2}:\d{2}$/);
    expect(formatTimestampFull('2026-10-27T21:02:11Z')).toMatch(/^27 Oct 2026, \d{2}:\d{2}:\d{2}$/);
  });

  it('spell September with three letters everywhere', () => {
    expect(formatDay('2026-09-12T10:00:00Z')).toBe('12 Sep');
    expect(formatDate('2026-09-12T10:00:00Z')).toBe('12 Sep 2026');
    expect(formatTimestamp('2026-09-12T10:00:00Z')).toMatch(/^12 Sep /);
    expect(formatUtcDay('2026-09-12')).toBe('12 Sep');
  });

  it('read a UTC day from a key or a timestamp whatever the viewer zone', () => {
    expect(formatUtcDay('2026-12-01')).toBe('1 Dec');
    expect(formatUtcDay('2026-12-01T00:00:00Z')).toBe('1 Dec');
    expect(formatUtcDate('2026-11-26T23:59:59Z')).toBe('26 Nov 2026');
  });

  it('prints a clock time with seconds', () => {
    expect(formatClockTime(0)).toMatch(/^\d{2}:\d{2}:\d{2}$/);
  });
});
