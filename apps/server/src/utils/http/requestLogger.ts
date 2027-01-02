import type { EventLogger } from '@nebula-chat/otel';

/** What a service or queue producer logs through: the request's `req.log` in production. */
export type RequestLogger = EventLogger<'warn'>;
