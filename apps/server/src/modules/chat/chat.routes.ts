import type { FastifyPluginCallbackZodOpenApi } from 'fastify-zod-openapi';
import { errorEnvelopeSchema } from '@nebula-chat/errors';
import { messageAllowanceHook } from '@server/modules/chat/chat.messageAllowance.hook';
import { spendAllowanceHook } from '@server/modules/chat/chat.spendAllowance.hook';
import {
  messageAllowanceSchema,
  sendMessageParamsSchema,
  sendMessageSchema,
  sentMessageSchema,
  spendAllowanceSchema,
} from '@server/modules/chat/chat.validation';
import { messageAllowanceService } from '@server/modules/chat/chat.messageAllowance.service';
import { spendAllowanceService } from '@server/modules/chat/chat.spendAllowance.service';
import { chatService } from '@server/modules/chat/chat.service';
import { getSessionData } from '@server/plugins/authGate/sessionData';
import { jsonResponse } from '@server/utils/jsonResponse';

// Mounted at `/api`: sending lives under the Session it goes to (ADR-0014).
const chatRoutes: FastifyPluginCallbackZodOpenApi = (app, _options, done) => {
  app.post('/sessions/:sessionId/messages', {
    schema: {
      description:
        'Send a user Message to one of the caller’s own Sessions. The Message is persisted and its reply is queued; nothing waits on the model. Read the reply as server-sent events from `GET /api/streams/{streamId}`. When the Session has a Run waiting on a Clarifying question, the Message is its answer whatever its `mode`: it resumes the Run on a new stream and the response carries that Run’s `runId`. With `regenerateMessageId`, the latest user Message is answered again in place of its old reply, which counts against the Message allowance like a send.',
      summary: 'Send message',
      tags: ['Chat'],
      operationId: 'sendMessage',
      params: sendMessageParamsSchema,
      body: sendMessageSchema,
      response: {
        202: jsonResponse('Message persisted and its reply queued', sentMessageSchema),
        400: jsonResponse(
          'Invalid request body or session ID; or a Parameter the Model does not take, or an effort above a Metered user’s cap (`InvalidParameter`)',
          errorEnvelopeSchema,
        ),
        403: jsonResponse(
          'Guest message allowance reached, monthly spend allowance reached (`SpendAllowanceReached`, with its reset date) — registration required; or a Premium model sent by a Metered user (`ModelNotAllowed`)',
          errorEnvelopeSchema,
        ),
        404: jsonResponse('Session not found or not owned by the caller', errorEnvelopeSchema),
        409: jsonResponse(
          'Session is archived — restore it first; or a Mock Session while mock is turned off',
          errorEnvelopeSchema,
        ),
        413: jsonResponse('Message exceeds the prompt token limit', errorEnvelopeSchema),
        429: jsonResponse('Rate limit exceeded', errorEnvelopeSchema),
      },
    },
    config: {
      access: 'user',
      rateLimit: {
        max: 10,
        timeWindow: '1 minute',
      },
    },
    // After the gate: reject a capped Guest before anything is persisted (ADR-0010 §4).
    preHandler: [messageAllowanceHook, spendAllowanceHook],
    handler: async (req, reply) => {
      const { user } = getSessionData(req);
      const sent = await chatService.sendMessage(req.params.sessionId, req.body, user, req.log);
      return reply.status(202).send(sent);
    },
  });

  // A plain read: no rate-limit override, and not the allowance hook —
  // it reports the allowance, it never spends it.
  app.get('/chat/message-allowance', {
    schema: {
      description:
        "How much of the caller's message allowance is left. Metered users (Guests and unverified Registered users) get their limit, live count and remaining sends; verified Registered users get `metered: false`.",
      summary: 'Get message allowance',
      tags: ['Chat'],
      operationId: 'getMessageAllowance',
      response: {
        200: jsonResponse("The caller's message allowance", messageAllowanceSchema),
      },
    },
    config: { access: 'user' },
    handler: async (req) => messageAllowanceService.get(getSessionData(req).user),
  });

  app.get('/chat/spend-allowance', {
    schema: {
      description:
        "How much of the caller's monthly spend allowance is left, in USD, and when it resets (the first instant of the next UTC month). Metered users get `capped: false`.",
      summary: 'Get spend allowance',
      tags: ['Chat'],
      operationId: 'getSpendAllowance',
      response: {
        200: jsonResponse("The caller's spend allowance", spendAllowanceSchema),
      },
    },
    config: { access: 'user' },
    handler: async (req) => spendAllowanceService.get(getSessionData(req).user),
  });
  done();
};

export default chatRoutes;
