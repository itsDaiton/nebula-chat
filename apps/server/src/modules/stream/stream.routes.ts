import type { FastifyPluginCallbackZodOpenApi } from 'fastify-zod-openapi';
import { errorEnvelopeSchema } from '@nebula-chat/errors';
import { runService } from '@server/modules/run/run.service';
import { streamService } from '@server/modules/stream/stream.service';
import {
  replyStreamHeadersSchema,
  replyStreamQuerySchema,
  replyStreamSchema,
  streamParamsSchema,
} from '@server/modules/stream/stream.validation';
import { getSessionData } from '@server/plugins/authGate/sessionData';
import { jsonResponse } from '@server/utils/http/jsonResponse';
import { setSseHeaders } from '@server/utils/http/sse';

const streamRoutes: FastifyPluginCallbackZodOpenApi = (app, _options, done) => {
  app.get('/:streamId', {
    schema: {
      description:
        'Relay a reply stream as server-sent events, from its first event (or after `Last-Event-ID`) to its `end` (ADR-0014). Only the User who sent the Message may read it. A stream that has expired answers 404: read the persisted Message instead.',
      summary: 'Read reply stream',
      tags: ['Streams'],
      operationId: 'readReplyStream',
      params: streamParamsSchema,
      querystring: replyStreamQuerySchema,
      headers: replyStreamHeadersSchema,
      response: {
        200: {
          description: 'The reply stream, as server-sent events',
          content: { 'text/event-stream': { schema: replyStreamSchema } },
        },
        400: jsonResponse('Invalid stream ID or Last-Event-ID format', errorEnvelopeSchema),
        404: jsonResponse(
          'Stream not found, expired, or not owned by the caller',
          errorEnvelopeSchema,
        ),
      },
    },
    config: { access: 'user' },
    handler: async (req, reply) => {
      const { streamId } = req.params;
      // An EventSource resends the last id it saw as a header; a hand-rolled reconnect uses the query.
      const afterId = req.headers['last-event-id'] ?? req.query.lastEventId ?? '0';
      // Before hijacking, so a 404 still goes through the error handler as the JSON envelope.
      await streamService.assertReadable(streamId, getSessionData(req).user.id);

      reply.hijack();
      setSseHeaders(reply);
      const { raw } = reply;
      raw.flushHeaders();
      const disconnected = new AbortController();
      raw.on('close', () => disconnected.abort());
      const write = (chunk: string) => raw.write(chunk);
      await streamService.relay(streamId, afterId, write, disconnected.signal, req.log);
      raw.end();
    },
  });
  app.post('/:streamId/cancel', {
    schema: {
      description:
        'Stop a Direct reply in flight: the worker aborts the model call, persists what it had produced and ends the stream with `end` { reason: "cancelled" }. Cancelling the last stream of a Run waiting on a Clarifying question cancels that Run. Cancelling a reply that already finished does nothing.',
      summary: 'Cancel reply stream',
      tags: ['Streams'],
      operationId: 'cancelReplyStream',
      params: streamParamsSchema,
      response: {
        204: { description: 'Stop requested, or the reply had already finished' },
        400: jsonResponse('Invalid stream ID format', errorEnvelopeSchema),
        404: jsonResponse('Stream not found or not owned by the caller', errorEnvelopeSchema),
      },
    },
    config: { access: 'user' },
    handler: async (req, reply) => {
      const { streamId } = req.params;
      const { id } = getSessionData(req).user;
      if ((await streamService.cancel(streamId, id, req.log)) === 'ended') {
        // A stream that ended on a Clarifying question leaves a waiting Run that this stop cancels.
        await runService.cancelWaitingRunOfStream(streamId, id, req.log);
      }
      return reply.status(204).send();
    },
  });
  done();
};

export default streamRoutes;
