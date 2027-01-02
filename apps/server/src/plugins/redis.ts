import fp from 'fastify-plugin';
import { closeQueue } from '@server/queue/queues';
import { closeRedis } from '@server/redis';

export default fp(
  (app, _options, done) => {
    // The queue runs on a connection the toolkit owns, so it closes first.
    app.addHook('onClose', async () => {
      await closeQueue();
      await closeRedis();
    });
    done();
  },
  { name: 'redis' },
);
