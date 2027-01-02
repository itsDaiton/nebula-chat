import { z } from 'zod';

/** The BullMQ queue that checks a stored Own key against its provider; the server enqueues, the worker consumes (ADR-0037). */
export const OWN_KEY_VALIDATION_QUEUE = 'own-key-validation';

export const ownKeyValidationJobSchema = z.object({ ownKeyId: z.uuid() });

export type OwnKeyValidationJob = z.infer<typeof ownKeyValidationJobSchema>;
