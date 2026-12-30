import type { RedisPubSub } from '@nebula-chat/redis';

/** `redis.pubsub` in memory: a publish reaches every handler on the channel, as it would on every server instance. */
export const createMemoryPubSub = () => {
  const handlers = new Map<string, Set<(message: string) => void>>();
  const pubsub: RedisPubSub = {
    publish: async (channel, message) => {
      const listening = handlers.get(channel) ?? new Set();
      for (const onMessage of listening) onMessage(message);
      return listening.size;
    },
    subscribe: async (channel, onMessage) => {
      handlers.set(channel, (handlers.get(channel) ?? new Set()).add(onMessage));
    },
    unsubscribe: async (channel, onMessage) => {
      handlers.get(channel)?.delete(onMessage);
    },
  };
  return { pubsub, subscribers: (channel: string) => handlers.get(channel)?.size ?? 0 };
};
