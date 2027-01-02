import { metrics } from '@nebula-chat/otel';

/** The Live channel sockets open on this server instance. */
export const openLiveSockets = metrics
  .getMeter('@nebula-chat/server')
  .createUpDownCounter('nebula_live_open_sockets', {
    description: 'Number of Live channel sockets open on this server instance',
  });
