import { z } from 'zod';
import {
  OWN_KEY_MAX_LENGTH,
  OWN_KEY_MIN_LENGTH,
  OWN_KEY_PROVIDERS,
  OWN_KEY_STATUSES,
  modelProviderSchema,
} from '@nebula-chat/contracts';
import { isoDateTimeSchema } from '@server/utils/isoDateTimeSchema';

// RSA-OAEP with SHA-256 under a 4096-bit key carries at most 446 bytes, so a key must stay well below that.
export const ownKeyParamsSchema = z.object({ provider: modelProviderSchema });

export const ownKeyBodySchema = z.object({
  key: z
    .string()
    .trim()
    .min(OWN_KEY_MIN_LENGTH)
    .max(OWN_KEY_MAX_LENGTH)
    .describe('The provider API key; write-only'),
});

export const ownKeySchema = z
  .object({
    provider: modelProviderSchema,
    lastFour: z.string().describe('The last four characters of the key'),
    status: z
      .enum(OWN_KEY_STATUSES)
      .describe('`pending` until the worker validates it; only a `valid` key is used'),
    updatedAt: isoDateTimeSchema,
  })
  .meta({ id: 'OwnKey' });

export const ownKeyListSchema = z
  .object({
    enabled: z.boolean().describe('Whether this server can store Own keys'),
    keys: z.array(ownKeySchema).max(OWN_KEY_PROVIDERS.length),
  })
  .meta({ id: 'OwnKeyList' });
