import { describe, expect, it } from 'vitest';
import { parseJson } from '@/modules/chat/streaming/parse/json';

describe('parseJson', () => {
  it('reads the JSON a frame carries', () => {
    expect(parseJson('{"token":"hi"}')).toEqual({ token: 'hi' });
  });

  it('is null for data that is not JSON', () => {
    expect(parseJson('not json')).toBeNull();
  });
});
