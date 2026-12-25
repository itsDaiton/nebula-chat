import { HttpResponse, http } from 'msw';
import { getGetMessageAllowanceMockHandler } from '@/libs/api/generated/chat/chat.msw';
import { getListSessionsMockHandler } from '@/libs/api/generated/sessions/sessions.msw';
import { API_ROUTE } from '@/test/api';
import { server } from '@/test/msw';

/** Serves what the chat page loads, for a route test whose flow lands there. */
export const serveChatPage = () =>
  server.use(
    getListSessionsMockHandler({ sessions: [], nextCursor: null, hasMore: false }),
    getGetMessageAllowanceMockHandler({ metered: false }),
  );

/** One SSE event as the server relays it; `id` is the stream entry id. */
export const sseFrame = (event: string, data: unknown, id?: string) =>
  `${id === undefined ? '' : `id: ${id}\n`}event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;

/** A UUID for a short Step name, so a frame fixture stays readable and passes the contract. */
export const stepUuid = (name: string) =>
  `00000000-0000-4000-8000-${[...name]
    .map((c) => c.charCodeAt(0).toString(16))
    .join('')
    .padStart(12, '0')
    .slice(-12)}`;

const sseResponse = (start: (controller: ReadableStreamDefaultController<Uint8Array>) => void) =>
  new HttpResponse(new ReadableStream({ start }), {
    headers: { 'Content-Type': 'text/event-stream' },
  });

const encode = (chunk: string) => new TextEncoder().encode(chunk);

/** Serves `chunks` one at a time, as the network would, as every reply stream (`GET /api/streams/:streamId`). */
export const mockReplyStream = (...chunks: string[]) =>
  http.get(API_ROUTE.replyStream, () =>
    sseResponse((controller) => {
      for (const chunk of chunks) controller.enqueue(encode(chunk));
      controller.close();
    }),
  );

/** Serves `chunks`, then holds the stream open until `finish` sends the rest, as a reply still being produced does. */
export const mockOpenReplyStream = (...chunks: string[]) => {
  let open: ReadableStreamDefaultController<Uint8Array> | undefined;
  return {
    handler: http.get(API_ROUTE.replyStream, () =>
      sseResponse((controller) => {
        open = controller;
        for (const chunk of chunks) controller.enqueue(encode(chunk));
      }),
    ),
    finish: (...rest: string[]) => {
      for (const chunk of rest) open?.enqueue(encode(chunk));
      open?.close();
    },
  };
};
