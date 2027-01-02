import websocket from '@fastify/websocket';
import fp from 'fastify-plugin';
import { logEvent } from '@nebula-chat/otel';

const CLOSE_GOING_AWAY = 1001;
// Enough for a browser to answer the close; `server.ts` gives the whole shutdown 10 s.
const CLOSE_GRACE_MS = 2_000;
// Clients send nothing, so a larger message is refused rather than buffered (ws allows 100 MB).
const MAX_PAYLOAD_BYTES = 1024;

export default fp(
  async (app) => {
    await app.register(websocket, {
      options: { maxPayload: MAX_PAYLOAD_BYTES },
      errorHandler: (err, socket, req) => {
        logEvent(req.log, 'warn', 'live.socket.failed', { err }, 'WebSocket failed');
        socket.terminate();
      },
      // Waits for the sockets, so each leaves its Redis channel before `onClose` closes Redis.
      preClose: async () => {
        const { websocketServer } = app;
        for (const socket of websocketServer.clients) socket.close(CLOSE_GOING_AWAY);
        const stragglers = setTimeout(() => {
          for (const socket of websocketServer.clients) socket.terminate();
        }, CLOSE_GRACE_MS);
        await new Promise<void>((resolve) => {
          websocketServer.close(() => resolve());
        });
        clearTimeout(stragglers);
      },
    });
  },
  { name: 'websocket' },
);
