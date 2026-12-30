import { liveChannel, serializeLiveMessage } from '@nebula-chat/redis';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createLiveHub } from '@server/modules/live/live.hub';
import { createMemoryPubSub } from '@server/test/memoryPubSub';

const fakeSocket = () => {
  const sent: string[] = [];
  return { sent, send: (data: string) => void sent.push(data) };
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
