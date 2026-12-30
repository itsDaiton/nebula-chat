import { vi } from 'vitest';

/** Stands in for the browser's `WebSocket`: records every connection and lets a test play the server. */
export const stubWebSocket = () => {
  const sockets: FakeWebSocket[] = [];

  class FakeWebSocket {
    onopen: (() => void) | null = null;
    onmessage: ((event: { data: unknown }) => void) | null = null;
    onclose: ((event: { code: number }) => void) | null = null;
    closedWith: number | undefined;

    constructor(readonly url: string) {
      sockets.push(this);
    }

    close(code: number) {
      this.closedWith = code;
      // The browser reports the close later, never inside the call.
      queueMicrotask(() => this.drop(code));
    }

    open() {
      this.onopen?.();
    }

    receive(data: unknown) {
      this.onmessage?.({ data });
    }

    drop(code = 1006) {
      this.onclose?.({ code });
    }
  }

  vi.stubGlobal('WebSocket', FakeWebSocket);
  return {
    sockets,
    latest: () => {
      const socket = sockets.at(-1);
      if (!socket) throw new Error('No socket was opened');
      return socket;
    },
  };
};
