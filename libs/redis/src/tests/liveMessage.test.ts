import { describe, expect, it } from 'vitest';
import { parseLiveMessage, serializeLiveMessage } from '../liveMessage';

describe('live messages', () => {
  it('reads back the event it wrapped, untouched', () => {
    const message = { kind: 'event', event: '{"type":"session.changed"}' } as const;

    expect(parseLiveMessage(serializeLiveMessage(message))).toEqual(message);
  });

  it('reads back a revoke', () => {
    expect(parseLiveMessage(serializeLiveMessage({ kind: 'revoked' }))).toEqual({
      kind: 'revoked',
    });
  });

  it.each([
    ['not JSON', 'nope'],
    ['null', 'null'],
    ['an unknown kind', JSON.stringify({ kind: 'other', event: '{}' })],
    ['an event that is not a string', JSON.stringify({ kind: 'event', event: {} })],
  ])('reads %s as null', (_name, raw) => {
    expect(parseLiveMessage(raw)).toBeNull();
  });
});
