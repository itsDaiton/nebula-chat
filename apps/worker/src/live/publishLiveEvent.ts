import { serializeLiveEvent } from '@nebula-chat/contracts';
import type { LiveEvent } from '@nebula-chat/contracts';
import { logEvent } from '@nebula-chat/otel';
import type { Logger } from '@nebula-chat/otel';
import { liveChannel, serializeLiveMessage } from '@nebula-chat/redis';
import type { RedisPubSub } from '@nebula-chat/redis';

export type LivePublisher = Pick<RedisPubSub, 'publish'>;

/** Tells every open tab of a User what changed; call it after the write commits. Never fails the job: a lost event is repaired by a resync. */
export const publishLiveEvent = async (
  pubsub: LivePublisher,
  userId: string,
  event: LiveEvent,
  logger: Logger,
): Promise<void> => {
  try {
    const message = serializeLiveMessage({ kind: 'event', event: serializeLiveEvent(event) });
    await pubsub.publish(liveChannel(userId), message);
  } catch (err) {
    logEvent(logger, 'warn', 'live.publish.failed', { err }, `Could not publish ${event.type}`);
  }
};
