import type { FastifyPluginCallbackZodOpenApi } from 'fastify-zod-openapi';
import { errorEnvelopeSchema } from '@nebula-chat/errors';
import {
  messageIdParamsSchema,
  listMessagesQuerySchema,
  messageResponseSchema,
  messagesArraySchema,
} from '@server/modules/message/message.validation';
import { messageService } from '@server/modules/message/message.service';
import { getSessionData } from '@server/plugins/authGate/sessionData';
import { jsonResponse } from '@server/utils/http/jsonResponse';

const messageRoutes: FastifyPluginCallbackZodOpenApi = (app, _options, done) => {
  app.get('/:messageId', {
    schema: {
      description: 'Retrieve one of the caller’s own messages by ID',
      summary: 'Get message by ID',
      tags: ['Messages'],
      operationId: 'getMessage',
      params: messageIdParamsSchema,
      response: {
        200: jsonResponse('Message retrieved successfully', messageResponseSchema),
        400: jsonResponse('Invalid message ID format', errorEnvelopeSchema),
        404: jsonResponse('Message not found or not owned by the caller', errorEnvelopeSchema),
      },
    },
    config: { access: 'user' },
    handler: async (req) =>
      messageService.getMessage(req.params.messageId, getSessionData(req).user.id),
  });

  app.get('', {
    schema: {
      description:
        'Retrieve the messages across the caller’s own sessions, newest first. Pass `sessionId` to list one session’s messages, oldest first; a session the caller does not own, or that does not exist, is a 404. At most the newest 10,000 are returned.',
      summary: 'List messages',
      tags: ['Messages'],
      operationId: 'listMessages',
      querystring: listMessagesQuerySchema,
      response: {
        200: jsonResponse('List of messages owned by the caller', messagesArraySchema),
        400: jsonResponse('Invalid session ID format', errorEnvelopeSchema),
        404: jsonResponse('Session not found or not owned by the caller', errorEnvelopeSchema),
      },
    },
    // and a `sessionId` filter narrows within them (ADR-0010 §2).
    config: { access: 'user' },
    handler: async (req) =>
      messageService.listMessages(getSessionData(req).user.id, req.query.sessionId),
  });
  done();
};

export default messageRoutes;
