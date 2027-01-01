import {
  LIVE_CLOSE_MAX_LIFETIME,
  LIVE_CLOSE_OVER_CAP,
  LIVE_CLOSE_REVOKED,
  parseLiveEvent,
} from '@nebula-chat/contracts';
import type { LiveChannelHandlers } from '@/modules/live/types/types';
import { SERVER_CONFIG } from '@/shared/config/serverConfig';

const CLOSE_NORMAL = 1000;
const FIRST_BACKOFF_MS = 500;
const MAX_BACKOFF_MS = 30_000;

// Full jitter: a deploy drops every tab at once, and they must not come back together.
const backoffMs = (attempt: number) =>
  Math.random() * Math.min(MAX_BACKOFF_MS, FIRST_BACKOFF_MS * 2 ** attempt);

/** Keeps one socket to the server open, reconnecting whenever it drops, until the returned function closes it or the server revokes it. */
export const openLiveChannel = ({ onEvent, onReopen }: LiveChannelHandlers): (() => void) => {
  let socket: WebSocket;
  let retry: ReturnType<typeof setTimeout> | undefined;
  let attempt = 0;
  let hasOpened = false;
  let isEvicted = false;

  const connect = () => {
    clearTimeout(retry);
    retry = undefined;
    isEvicted = false;
    // `http` becomes `ws` and `https` becomes `wss`.
    socket = new WebSocket(SERVER_CONFIG.getApiEndpoint('/api/live').replace(/^http/, 'ws'));

    socket.onopen = () => {
      attempt = 0;
      if (hasOpened) onReopen();
      hasOpened = true;
    };
    socket.onmessage = ({ data }: MessageEvent<unknown>) => {
      const event = typeof data === 'string' ? parseLiveEvent(data) : null;
      if (event) onEvent(event);
    };
    // A refused handshake (401, 403, 429) arrives here as 1006 like any drop: the browser hides its status.
    socket.onclose = ({ code }) => {
      if (code === LIVE_CLOSE_MAX_LIFETIME) {
        connect();
        return;
      }
      if (code === LIVE_CLOSE_REVOKED) return;
      if (code === LIVE_CLOSE_OVER_CAP) {
        isEvicted = true;
        return;
      }
      retry = setTimeout(connect, backoffMs(attempt));
      attempt += 1;
    };
  };

  const connectIfWaiting = () => {
    if (retry !== undefined) connect();
  };
  const onVisibilityChange = () => {
    if (document.visibilityState !== 'visible') return;
    if (isEvicted) connect();
    else connectIfWaiting();
  };

  window.addEventListener('online', connectIfWaiting);
  document.addEventListener('visibilitychange', onVisibilityChange);
  connect();

  return () => {
    window.removeEventListener('online', connectIfWaiting);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    clearTimeout(retry);
    socket.onopen = null;
    socket.onmessage = null;
    socket.onclose = null;
    socket.close(CLOSE_NORMAL);
  };
};
