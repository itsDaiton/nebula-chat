import fp from 'fastify-plugin';
import { closeDb } from '@server/db';

// Named, as every plugin here: fastify-plugin reads an unnamed one's name off a stack trace, which at boot parses the source map.
export default fp(
  (app, _options, done) => {
    app.addHook('onClose', closeDb);
    done();
  },
  { name: 'db' },
);
