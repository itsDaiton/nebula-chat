/**
 * The event catalogue: every `event.name` a line may carry. Names are stable identifiers to filter and alert on, so add new ones rather than repurposing old;
 * the `*.log` names are generic, stamped by adapters on third-party logger lines.
 */
export type LogEventName =
  // HTTP
  | 'http.request.received'
  | 'http.request.completed'
  | 'http.request.failed'
  | 'http.request.rejected'
  // Chat
  | 'chat.reply.completed'
  | 'chat.run.completed'
  | 'chat.run.step.failed'
  | 'chat.run.retrying'
  | 'chat.run.waiting'
  | 'chat.run.wait.settled'
  | 'chat.run.wait.timed_out'
  | 'chat.reply.cancel.requested'
  | 'chat.stream.relay.failed'
  | 'chat.stream.end.failed'
  | 'model_call.record.failed'
  // Purge (the worker, ADR-0028)
  | 'account.purge.completed'
  | 'account.purge.user.failed'
  // Own keys (the worker, ADR-0037)
  | 'own_key.validated'
  | 'own_key.rewrap.completed'
  | 'own_key.rewrap.failed'
  // Jobs (the worker, ADR-0013)
  | 'job.payload.rejected'
  | 'job.queue.failed'
  | 'worker.ping.failed'
  // LLM
  | 'llm.stream.started'
  | 'llm.stream.finished'
  // Live channel (the server, ADR-0040)
  | 'live.socket.opened'
  | 'live.socket.closed'
  | 'live.socket.failed'
  | 'live.publish.failed'
  | 'live.subscribe.failed'
  | 'live.unsubscribe.failed'
  // Cache
  | 'cache.read.failed'
  | 'cache.write.failed'
  // Profile image storage
  | 'profile_image.delete.failed'
  | 'profile_image.orphaned'
  // Redis
  | 'redis.connection.failed'
  | 'redis.connection.restored'
  // Postgres
  | 'db.connection.failed'
  // Lifecycle
  | 'server.started'
  | 'server.start.failed'
  | 'server.shutdown.failed'
  | 'worker.started'
  | 'worker.start.failed'
  | 'worker.shutdown.failed'
  | 'worker.presence.failed'
  | 'redis.connect.failed'
  | 'otel.started'
  | 'otel.start.failed'
  | 'otel.log_export.failed'
  | 'otel.log_export.restored'
  // Auth
  | 'auth.user_deleted_callback.failed'
  // Adapters
  | 'auth.library.log'
  | 'otel.diag.log'
  | 'fastify.log';
