import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { groupSessions } from '@/modules/sessions/utils/groupSessions';

const aSessionFrom = (createdAt: Date) => ({
  id: createdAt.toISOString(),
  title: 'A Session',
  createdAt: createdAt.toISOString(),
  archived: false,
  archivedAt: null,
  messageCount: 0,
  replyMode: 'direct' as const,
  mock: false,
  parameters: {},
});

// Built from local parts, so every case holds in whichever time zone the tests run.
const now = new Date(2026, 5, 15, 12).getTime();
const groupFor = (createdAt: Date) => groupSessions([aSessionFrom(createdAt)], now)[0]?.id;

describe('groupSessions', () => {
  it.each([
    ['the first moment of today', new Date(2026, 5, 15, 0, 0, 0), 'today'],
    ['the last moment of yesterday', new Date(2026, 5, 14, 23, 59, 59), 'thisWeek'],
    ['the first moment of the seventh day back', new Date(2026, 5, 8, 0, 0, 0), 'thisWeek'],
    ['the last moment of the eighth day back', new Date(2026, 5, 7, 23, 59, 59), 'earlier'],
    ['a moment ahead of a slow clock', new Date(2026, 5, 15, 12, 5), 'today'],
  ])('puts %s in its group', (_, createdAt, expected) => {
    expect(groupFor(createdAt)).toBe(expected);
  });

  it('keeps the list order inside a group and leaves an empty group out', () => {
    const [late, early, old] = [
      new Date(2026, 5, 15, 11),
      new Date(2026, 5, 15, 9),
      new Date(2026, 1, 1),
    ].map(aSessionFrom);

    expect(
      groupSessions(
        [late, early, old].filter((s) => s !== undefined),
        now,
      ),
    ).toEqual([
      { id: 'today', sessions: [late, early] },
      { id: 'earlier', sessions: [old] },
    ]);
  });

  it('has no group for an empty list', () => {
    expect(groupSessions([], now)).toEqual([]);
  });
});

describe('groupSessions in the time zone of the User', () => {
  beforeEach(() => {
    vi.stubEnv('TZ', 'Pacific/Auckland');
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('reads the day the User sees, not the UTC one', () => {
    // 22:00 UTC on the 14th is already 10:00 on the 15th in Auckland.
    const session = aSessionFrom(new Date('2026-06-14T22:00:00.000Z'));

    expect(groupSessions([session], Date.parse('2026-06-15T01:00:00.000Z'))[0]?.id).toBe('today');
  });
});
