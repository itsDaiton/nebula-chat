import type { onRequestAsyncHookHandler } from 'fastify';
import { TooManyRequestsError } from '@nebula-chat/errors';
import { getSessionData } from '@server/plugins/authGate/sessionData';
import { redis } from '@server/redis';

const WINDOW_SECONDS = 60 * 60;

type PerUserLimit = {
  /** Redis key prefix; the User id is appended. */
  key: string;
  /** Requests a User may make per hour. */
  limit: number;
  /** The 429 reads "You can <action> at most <limit> <subject> an hour." */
  action: string;
  subject: string;
};

// After a gate that sets the session; the count lives in Redis so the limit holds across instances.
export const perUserLimit =
  ({ key, limit, action, subject }: PerUserLimit): onRequestAsyncHookHandler =>
  async (req) => {
    const { user } = getSessionData(req);
    const count = await redis.authStore.increment(`${key}:${user.id}`, WINDOW_SECONDS);
    if (count > limit) {
      throw new TooManyRequestsError(
        `You can ${action} at most ${limit} ${subject} an hour. Try again later.`,
      );
    }
  };
