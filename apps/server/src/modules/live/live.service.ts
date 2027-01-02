import type { WebSocket } from '@fastify/websocket';
import { LIVE_CLOSE_MAX_LIFETIME, serializeLiveEvent } from '@nebula-chat/contracts';
import type { LiveEvent } from '@nebula-chat/contracts';
import { logEvent } from '@nebula-chat/otel';
import type { EventLogger } from '@nebula-chat/otel';
import { liveChannel, serializeLiveMessage } from '@nebula-chat/redis';
import type { LiveMessage } from '@nebula-chat/redis';
import { startHeartbeat } from '@server/modules/live/live.heartbeat';
import { createLiveHub } from '@server/modules/live/live.hub';
import { openLiveSockets } from '@server/modules/live/live.metrics';
import { redis } from '@server/redis';
import type { RequestLogger } from '@server/utils/http/requestLogger';

// The next handshake re-checks auth (ADR-0040).
const MAX_LIFETIME_MS = 60 * 60 * 1000;
const CLOSE_INTERNAL_ERROR = 1011;

const hub = createLiveHub(redis.pubsub);

const sendToUser = (
  userId: string,
  message: LiveMessage,
  what: string,
  log: RequestLogger,
): void => {
  redis.pubsub.publish(liveChannel(userId), serializeLiveMessage(message)).catch((err: unknown) => {
    logEvent(log, 'warn', 'live.publish.failed', { err }, `Could not publish ${what}`);
  });
};

export const liveService = {
  /** Tells every open tab of a User what changed; call it after the write commits. Never fails the write: a lost event is repaired by a resync. */
  publish(userId: string, event: LiveEvent, log: RequestLogger): void {
    sendToUser(userId, { kind: 'event', event: serializeLiveEvent(event) }, event.type, log);
  },

  /** Closes every socket of a User, on every instance, once their auth sessions are revoked. A lost one still ends at its maximum lifetime. */
  revoke(userId: string, log: RequestLogger): void {
    sendToUser(userId, { kind: 'revoked' }, 'the revoke', log);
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
