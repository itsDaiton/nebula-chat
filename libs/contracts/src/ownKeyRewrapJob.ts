import { z } from 'zod';

/** The BullMQ queue that re-encrypts stored Own keys to the current key version after a rotation. */
export const OWN_KEY_REWRAP_QUEUE = 'own-key-rewrap';

/** The re-wrap reads every stale key from Postgres, so the payload is empty. */
export const ownKeyRewrapJobSchema = z.object({});

export type OwnKeyRewrapJob = z.infer<typeof ownKeyRewrapJobSchema>;
