import type { WebSocket } from '@fastify/websocket';

// Under Cloudflare's 100 s idle limit.
const PING_INTERVAL_MS = 30_000;

/** Pings the socket and terminates it once a ping goes unanswered: a half-open connection never closes by itself. */
export const startHeartbeat = (socket: WebSocket): (() => void) => {
  let answered = true;
  socket.on('pong', () => {
    answered = true;
  });
  const timer = setInterval(() => {
    if (!answered) {
      socket.terminate();
      return;
    }
    answered = false;
    socket.ping();
  }, PING_INTERVAL_MS);
  return () => clearInterval(timer);
};
