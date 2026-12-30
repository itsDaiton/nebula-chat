import type { onRequestAsyncHookHandler } from 'fastify';
import { ForbiddenError } from '@nebula-chat/errors';
import { allowedOrigins } from '@server/config/cors.config';

// CORS does not cover WebSockets, so this alone stops another site opening one with the User's cookie. Browsers always send Origin.
export const liveOriginHook: onRequestAsyncHookHandler = async (req) => {
  const { origin } = req.headers;
  if (origin === undefined || !allowedOrigins.has(origin)) {
    throw new ForbiddenError('Origin not allowed');
  }
};
