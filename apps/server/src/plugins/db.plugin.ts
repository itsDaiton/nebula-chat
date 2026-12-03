import fp from 'fastify-plugin';
import { closeDb } from '@server/db';

export default fp(async (app) => {
  app.addHook('onClose', closeDb);
});
