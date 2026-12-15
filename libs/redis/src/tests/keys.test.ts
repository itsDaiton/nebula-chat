import { describe, it, expect } from 'vitest';
import {
  buildKey,
  hashText,
  replyCacheKey,
  runCancelKey,
  sessionStreamKey,
  streamCancelKey,
  streamEndedKey,
  streamKey,
  streamOwnerKey,
} from '../keys';

describe('hashText', () => {
  it('is deterministic for the same input', () => {
    expect(hashText('hello')).toBe(hashText('hello'));
  });

  it('differs for different input', () => {
    expect(hashText('hello')).not.toBe(hashText('world'));
  });

  it('defaults to a 16-character digest', () => {
    expect(hashText('hello')).toHaveLength(16);
  });

  it('respects a custom length', () => {
    expect(hashText('hello', 8)).toHaveLength(8);
  });
});

describe('buildKey', () => {
  it('joins parts with colons', () => {
    expect(buildKey('session', 'abc', 'model', 'gpt-4o-mini')).toBe(
      'session:abc:model:gpt-4o-mini',
    );
  });

  it('coerces numeric parts', () => {
    expect(buildKey('page', 2)).toBe('page:2');
  });
});

describe('reply stream keys', () => {
  const keysFor = (id: string) => [
    streamKey(id),
    streamCancelKey(id),
    streamEndedKey(id),
    streamOwnerKey(id),
    sessionStreamKey(id),
    runCancelKey(id),
  ];

  it('gives a stream, its flags and its records each a key of their own', () => {
    const keys = keysFor('abc');

    expect(new Set(keys).size).toBe(keys.length);
  });

  it('carries the id in every key, so two replies never share one', () => {
    for (const key of keysFor('abc')) expect(key).toContain('abc');
    expect(keysFor('abc')).not.toEqual(keysFor('xyz'));
  });
});

describe('replyCacheKey', () => {
  it('is stable for the same Session, Model and prompt', () => {
    expect(replyCacheKey('sess', 'gpt', 'hello')).toBe(replyCacheKey('sess', 'gpt', 'hello'));
  });

  it('differs when the Session, the Model or the prompt differs', () => {
    const base = replyCacheKey('sess', 'gpt', 'hello');

    expect(replyCacheKey('other', 'gpt', 'hello')).not.toBe(base);
    expect(replyCacheKey('sess', 'claude', 'hello')).not.toBe(base);
    expect(replyCacheKey('sess', 'gpt', 'goodbye')).not.toBe(base);
  });
});
