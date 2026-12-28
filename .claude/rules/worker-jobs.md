---
paths:
  - 'apps/worker/src/jobs/**'
  - 'apps/worker/src/boot/**'
  - 'apps/worker/src/worker.ts'
---

# Jobs

- A job type is one `defineProcessor` call (`jobs/defineProcessor.ts`): its queue, its contracts schema, the IDs its lines carry and what it runs. The payload check, the `job.payload.rejected` line (with the error), the logger bound to `nebula.job.id` and the payload's IDs, and the BullMQ consumer span all live there; a processor never repeats them.
- A job that continues the server's trace says so with `carrier`; the span otherwise starts its own root.
- A rejected payload is logged under the job's component: `chat` for the reply jobs, none for a job outside chat. A new component is a change to `@nebula-chat/otel`, not a string in a processor.
- A processor throws only to have BullMQ retry; a payload that breaks the contract has no stream or caller, so it is logged and dropped.
- `QueuedJob` is the shape a processor reads off a BullMQ job (`jobs/queuedJob.ts`); no processor file exports it. Whether a job is on its last try is `isFinalAttempt` there, not arithmetic in a processor.
- A job type is also one `boot.startWorker` entry in `worker.ts`; the registry (`boot/bootRegistry.ts`) gives the worker its dedicated connection, idle-polling options and error line, and closes it on shutdown. No second list.
- Never a BullMQ job scheduler or a job delayed for hours: while a queue holds a delayed job, its idle worker polls Redis every 10 s instead of every 5 minutes, and production Redis bills per command. A daily job follows `jobs/schedulePurge.ts`.
- A job the worker enqueues goes through the contracts' options and parse and carries the trace (`jobs/enqueueRun.ts`); queue names and job ids come from `@nebula-chat/contracts`, never a literal.
