import { describe, expect, it } from 'vitest';
import { parseLiveEvent, serializeLiveEvent } from '../liveEvent';

const SESSION_ID = '11111111-1111-4111-8111-111111111111';

describe('live events', () => {
  it.each([
    { type: 'session.changed', sessionId: SESSION_ID },
    { type: 'reply.changed', sessionId: SESSION_ID },
    { type: 'ownKey.changed' },
  ] as const)('reads back the $type event it wrote', (event) => {
    expect(parseLiveEvent(serializeLiveEvent(event))).toEqual(event);
  });

  it.each([
    ['not JSON', 'nope'],
    ['an unknown type', JSON.stringify({ type: 'session.deleted', sessionId: SESSION_ID })],
    ['a missing Session id', JSON.stringify({ type: 'session.changed' })],
    ['an id that is not a UUID', JSON.stringify({ type: 'session.changed', sessionId: '1' })],
  ])('reads %s as null', (_name, raw) => {
    expect(parseLiveEvent(raw)).toBeNull();
  });
});
