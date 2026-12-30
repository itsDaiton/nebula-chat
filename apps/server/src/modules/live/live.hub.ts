import { liveChannel, parseLiveMessage } from '@nebula-chat/redis';
import type { RedisPubSub } from '@nebula-chat/redis';
import type { LiveReceiver, LiveUser } from '@server/modules/live/live.types';

/** This server instance's open sockets, by User: subscribed to a User's Live channel while it holds one of theirs. */
export const createLiveHub = (pubsub: RedisPubSub) => {
  const users = new Map<string, LiveUser>();

  const addUser = (userId: string): LiveUser => {
    const sockets = new Set<LiveReceiver>();
    const onMessage = (raw: string) => {
      const message = parseLiveMessage(raw);
      if (message) for (const socket of sockets) socket.send(message.event);
    };
    const subscribed = pubsub.subscribe(liveChannel(userId), onMessage);
    const user = { sockets, onMessage, subscribed };
    users.set(userId, user);
    return user;
  };

  return {
    /** Resolves once the socket receives its User's events; rejects when the channel could not be subscribed. */
    join: (userId: string, socket: LiveReceiver): Promise<void> => {
      const user = users.get(userId) ?? addUser(userId);
      user.sockets.add(socket);
      return user.subscribed;
    },
    leave: async (userId: string, socket: LiveReceiver): Promise<void> => {
      const user = users.get(userId);
      if (!user?.sockets.delete(socket) || user.sockets.size > 0) return;
      users.delete(userId);
      await pubsub.unsubscribe(liveChannel(userId), user.onMessage);
    },
  };
};
