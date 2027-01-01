import { liveChannel, serializeLiveMessage } from '@nebula-chat/redis';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createLiveHub } from '@server/modules/live/live.hub';
import { createMemoryPubSub } from '@server/test/memoryPubSub';

const fakeSocket = () => {
  const sent: string[] = [];
  const closed: number[] = [];
  return {
    sent,
    closed,
    send: (data: string) => void sent.push(data),
    close: (code: number) => void closed.push(code),
  };
};

const ADA = liveChannel('ada');

let redis: ReturnType<typeof createMemoryPubSub>;
let hub: ReturnType<typeof createLiveHub>;

const publish = (channel: string, event: string) =>
  redis.pubsub.publish(channel, serializeLiveMessage({ kind: 'event', event }));

beforeEach(() => {
  redis = createMemoryPubSub();
  hub = createLiveHub(redis.pubsub);
});

describe('createLiveHub', () => {
  it('sends an event to every socket of its User and to nobody else', async () => {
    const [laptop, phone, stranger] = [fakeSocket(), fakeSocket(), fakeSocket()];
    await Promise.all([
      hub.join('ada', laptop),
      hub.join('ada', phone),
      hub.join('grace', stranger),
    ]);

    await publish(ADA, 'changed');

    expect(laptop.sent).toEqual(['changed']);
    expect(phone.sent).toEqual(['changed']);
    expect(stranger.sent).toEqual([]);
  });

  it('reaches a User whose sockets are on two server instances', async () => {
    const [here, there] = [fakeSocket(), fakeSocket()];
    await hub.join('ada', here);
    await createLiveHub(redis.pubsub).join('ada', there);

    await publish(ADA, 'changed');

    expect([here.sent, there.sent]).toEqual([['changed'], ['changed']]);
  });

  it('listens on a User’s channel once, from their first socket to their last', async () => {
    const [first, second] = [fakeSocket(), fakeSocket()];
    await hub.join('ada', first);
    await hub.join('ada', second);
    expect(redis.subscribers(ADA)).toBe(1);

    await hub.leave('ada', first);
    expect(redis.subscribers(ADA)).toBe(1);

    await hub.leave('ada', second);
    expect(redis.subscribers(ADA)).toBe(0);
  });

  it('listens again when a User comes back', async () => {
    const [before, after] = [fakeSocket(), fakeSocket()];
    await hub.join('ada', before);
    await hub.leave('ada', before);
    await hub.join('ada', after);

    await publish(ADA, 'changed');

    expect(before.sent).toEqual([]);
    expect(after.sent).toEqual(['changed']);
  });

  it('closes every socket of a revoked User with 4401, on every instance, and sends nothing', async () => {
    const [here, there, stranger] = [fakeSocket(), fakeSocket(), fakeSocket()];
    await hub.join('ada', here);
    await createLiveHub(redis.pubsub).join('ada', there);
    await hub.join('grace', stranger);

    await redis.pubsub.publish(ADA, serializeLiveMessage({ kind: 'revoked' }));

    expect([here.closed, there.closed]).toEqual([[4401], [4401]]);
    expect([here.sent, there.sent]).toEqual([[], []]);
    expect(stranger.closed).toEqual([]);
  });

  it('closes a User’s oldest socket with 4008 to make room for their 11th', async () => {
    const stranger = fakeSocket();
    await hub.join('grace', stranger);
    const sockets = Array.from({ length: 12 }, fakeSocket);
    for (const socket of sockets.slice(0, 10)) await hub.join('ada', socket);
    expect(sockets.flatMap(({ closed }) => closed)).toEqual([]);

    // The evicted one has not finished closing when the next joins: it must not be picked twice.
    for (const socket of sockets.slice(10)) await hub.join('ada', socket);

    const [first, second, ...kept] = sockets;
    expect([first?.closed, second?.closed]).toEqual([[4008], [4008]]);
    expect(kept.flatMap(({ closed }) => closed)).toEqual([]);
    expect(stranger.closed).toEqual([]);
  });

  it('keeps listening when an evicted socket leaves', async () => {
    const sockets = Array.from({ length: 11 }, fakeSocket);
    for (const socket of sockets) await hub.join('ada', socket);

    await hub.leave('ada', sockets[0] ?? fakeSocket());
    await publish(ADA, 'changed');

    expect(sockets.map(({ sent }) => sent.length)).toEqual([0, ...Array<number>(10).fill(1)]);
  });

  it('forwards nothing it cannot read', async () => {
    const socket = fakeSocket();
    await hub.join('ada', socket);

    await redis.pubsub.publish(ADA, 'not an envelope');

    expect(socket.sent).toEqual([]);
  });

  it('tells every socket waiting on a failed subscribe', async () => {
    redis.pubsub.subscribe = vi.fn().mockRejectedValue(new Error('Connection is closed.'));

    const joins = [hub.join('ada', fakeSocket()), hub.join('ada', fakeSocket())];

    await expect(joins[0]).rejects.toThrow('Connection is closed.');
    await expect(joins[1]).rejects.toThrow('Connection is closed.');
  });
});
