import { LIVE_CLOSE_OVER_CAP, LIVE_CLOSE_REVOKED } from '@nebula-chat/contracts';
import { liveChannel, parseLiveMessage } from '@nebula-chat/redis';
import type { RedisPubSub } from '@nebula-chat/redis';
import type { LiveReceiver, LiveUser } from '@server/modules/live/live.types';

// Per instance, which bounds what one User can hold without a count across instances.
const MAX_SOCKETS_PER_USER = 10;

const closeOldest = ({ sockets }: LiveUser) => {
  const [oldest] = sockets;
  if (!oldest) return;
  // Gone at once, not on its `close`: a tab slow to answer must not hold a place.
  sockets.delete(oldest);
  oldest.close(LIVE_CLOSE_OVER_CAP);
};

/** This server instance's open sockets, by User: subscribed to a User's Live channel while it holds one of theirs. */
export const createLiveHub = (pubsub: RedisPubSub) => {
  const users = new Map<string, LiveUser>();

  const addUser = (userId: string): LiveUser => {
    const sockets = new Set<LiveReceiver>();
    const onMessage = (raw: string) => {
      const message = parseLiveMessage(raw);
      if (!message) return;
      for (const socket of sockets) {
        // Each leaves as it closes, and the last one ends the subscription.
        if (message.kind === 'revoked') socket.close(LIVE_CLOSE_REVOKED);
        else socket.send(message.event);
      }
    };
    const subscribed = pubsub.subscribe(liveChannel(userId), onMessage);
    const user = { sockets, onMessage, subscribed };
    users.set(userId, user);
    return user;
  };

  return {
    /** Makes room under the cap, then resolves once the socket receives its User's events; rejects when the channel could not be subscribed. */
    join: (userId: string, socket: LiveReceiver): Promise<void> => {
      const user = users.get(userId) ?? addUser(userId);
      if (user.sockets.size >= MAX_SOCKETS_PER_USER) closeOldest(user);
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
