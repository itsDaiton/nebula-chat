import underPressure from '@fastify/under-pressure';
import fp from 'fastify-plugin';
import { env } from '@server/env';

/** Route `config` for the liveness probe: a slow but running process must not read as down. */
export const neverShed = {
  pressureHandler: (): undefined => undefined,
};

// Long enough for a slow boot, and for the second of measuring after it.
const START_UP_MS = 10_000;

/** Sheds load with a 503 while the mean event loop delay is over `MAX_EVENT_LOOP_DELAY_MS`. */
export default fp(
  async (app) => {
    const startedAt = performance.now();
    await app.register(underPressure, {
      maxEventLoopDelay: env.MAX_EVENT_LOOP_DELAY_MS,
      pressureHandler: async (_req, reply, type, value) => {
        // A loop blocked for a whole second reads as infinite. Booting does that too, and is over by the time a request comes.
        if (value === Infinity && performance.now() - startedAt < START_UP_MS) return;
        reply.header('Retry-After', 10);
        // The measured value rides in the message, so the shed request's `http.request.failed` line shows it.
        const message = `Service Unavailable: ${type} ${Math.round(Number(value))} ms over the ${env.MAX_EVENT_LOOP_DELAY_MS} ms limit`;
        throw Object.assign(new Error(message), { code: 'FST_UNDER_PRESSURE', statusCode: 503 });
      },
    });
  },
  { name: 'underPressure' },
);
