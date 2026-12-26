import fp from 'fastify-plugin';
import { closeDb } from '@server/db';

// Named, as every plugin here: fastify-plugin reads an unnamed one's name off a stack trace, which at boot parses the source map.
export default fp(
  async (app) => {
    app.addHook('onClose', closeDb);
  },
  { name: 'db' },
);
