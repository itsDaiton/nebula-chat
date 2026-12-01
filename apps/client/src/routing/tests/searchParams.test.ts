import { describe, expect, it } from 'vitest';
import {
  optionalSearchDay,
  optionalSearchEnum,
  optionalSearchEnumList,
  optionalSearchError,
  optionalSearchText,
  optionalSearchUuid,
} from '@/routing/searchParams';

const ID = '8f14e45f-ceea-467f-a0e6-1d5a8f3b9c21';

describe('optionalSearchText', () => {
  it('turns a JSON-parsed scalar back into text and drops a structured value', () => {
    expect(optionalSearchText.parse('abc')).toBe('abc');
    expect(optionalSearchText.parse(123)).toBe('123');
    expect(optionalSearchText.parse(true)).toBe('true');
    expect(optionalSearchText.parse(['a', 'b'])).toBeUndefined();
    expect(optionalSearchText.parse(undefined)).toBeUndefined();
  });
});

describe('optionalSearchError', () => {
  it('keeps a malformed value as an unrecognised error', () => {
    expect(optionalSearchError.parse('access_denied')).toBe('access_denied');
    expect(optionalSearchError.parse({ a: 1 })).toBe('MALFORMED');
  });
});

describe('optionalSearchUuid', () => {
  it('keeps an id and drops anything else', () => {
    expect(optionalSearchUuid.parse(ID)).toBe(ID);
    expect(optionalSearchUuid.parse('not-an-id')).toBeUndefined();
    expect(optionalSearchUuid.parse(42)).toBeUndefined();
  });
});

describe('optionalSearchDay', () => {
  it('keeps a YYYY-MM-DD day and drops anything else', () => {
    expect(optionalSearchDay.parse('2026-12-01')).toBe('2026-12-01');
    expect(optionalSearchDay.parse('1 Dec')).toBeUndefined();
    expect(optionalSearchDay.parse(20261201)).toBeUndefined();
  });
});

describe('optionalSearchEnum', () => {
  const sections = optionalSearchEnum(['profile', 'keys'] as const);

  it('keeps a member and drops anything else', () => {
    expect(sections.parse('keys')).toBe('keys');
    expect(sections.parse('other')).toBeUndefined();
    expect(sections.parse(undefined)).toBeUndefined();
  });
});

describe('optionalSearchEnumList', () => {
  const statuses = optionalSearchEnumList(['active', 'banned'] as const);

  it('keeps a list of members and drops a list with any other', () => {
    expect(statuses.parse(['active', 'banned'])).toEqual(['active', 'banned']);
    expect(statuses.parse(['active', 'gone'])).toBeUndefined();
    expect(statuses.parse('active')).toBeUndefined();
  });
});
