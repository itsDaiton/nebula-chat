import { parseLiveEvent } from '@nebula-chat/contracts';
import type { LiveEvent } from '@nebula-chat/contracts';
import { parseLiveMessage } from '@nebula-chat/redis';
import type { LivePublisher } from '@worker/live/publishLiveEvent';

/** The Live channel in memory: what was published, and on which channel. `operations` logs each publish among other writes. */
export const memoryPublisher = (operations: string[] = []) => {
  const published: { channel: string; event: LiveEvent | null }[] = [];
  const pubsub: LivePublisher = {
    publish: async (channel, message) => {
      const live = parseLiveMessage(message);
      const event = live?.kind === 'event' ? parseLiveEvent(live.event) : null;
      published.push({ channel, event });
      operations.push(`publish:${event?.type}`);
      return 1;
    },
  };
  return { pubsub, published };
};
