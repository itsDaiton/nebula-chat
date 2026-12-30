import type { WebSocket } from '@fastify/websocket';
import { LIVE_CLOSE_MAX_LIFETIME, serializeLiveEvent } from '@nebula-chat/contracts';
import type { LiveEvent } from '@nebula-chat/contracts';
import { logEvent } from '@nebula-chat/otel';
import type { EventLogger } from '@nebula-chat/otel';
import { liveChannel, serializeLiveMessage } from '@nebula-chat/redis';
import { logger } from '@server/logger';
import { startHeartbeat } from '@server/modules/live/live.heartbeat';
import { createLiveHub } from '@server/modules/live/live.hub';
import { openLiveSockets } from '@server/modules/live/live.metrics';
import { redis } from '@server/redis';

// The next handshake re-checks auth (ADR-0040).
const MAX_LIFETIME_MS = 60 * 60 * 1000;
const CLOSE_INTERNAL_ERROR = 1011;

const hub = createLiveHub(redis.pubsub);

const sendToUser = async (userId: string, event: LiveEvent): Promise<void> => {
  const message = serializeLiveMessage({ kind: 'event', event: serializeLiveEvent(event) });
  await redis.pubsub.publish(liveChannel(userId), message);
};

export const liveService = {
  /** Tells every open tab of a User what changed; call it after the write commits. Never fails the write: a lost event is repaired by a resync. */
  publish(userId: string, event: LiveEvent): void {
    sendToUser(userId, event).catch((err: unknown) => {
      logEvent(
        logger,
        'warn',
        'live.publish.failed',
        { err, 'user.id': userId },
        `Could not publish ${event.type}`,
      );
    });
  },

  /** Runs one open socket until it closes. */
  connect(socket: WebSocket, userId: string, log: EventLogger<'debug' | 'info' | 'warn'>): void {
    const openedAt = performance.now();
    openLiveSockets.add(1);
    logEvent(log, 'debug', 'live.socket.opened', {}, 'Live channel opened');

    const stopHeartbeat = startHeartbeat(socket);
    const lifetime = setTimeout(() => socket.close(LIVE_CLOSE_MAX_LIFETIME), MAX_LIFETIME_MS);

    socket.once('close', (code: number) => {
      stopHeartbeat();
      clearTimeout(lifetime);
      openLiveSockets.add(-1);
      logEvent(
        log,
        'info',
        'live.socket.closed',
        {
          'nebula.live.close_code': code,
          'nebula.duration_ms': Math.round(performance.now() - openedAt),
        },
        `Live channel closed · ${code}`,
      );
      hub.leave(userId, socket).catch((err: unknown) => {
        logEvent(log, 'warn', 'live.unsubscribe.failed', { err }, 'Could not leave the channel');
      });
    });

    hub.join(userId, socket).catch((err: unknown) => {
      logEvent(log, 'warn', 'live.subscribe.failed', { err }, 'Could not join the channel');
      socket.close(CLOSE_INTERNAL_ERROR);
    });
  },
};
