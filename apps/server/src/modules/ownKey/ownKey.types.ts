import type { z } from 'zod';
import type { OwnKeyProvider, OwnKeyStatus } from '@nebula-chat/contracts';
import type {
  ownKeyBodySchema,
  ownKeyListSchema,
  ownKeyParamsSchema,
  ownKeySchema,
} from '@server/modules/ownKey/ownKey.validation';

export type OwnKeyParams = z.infer<typeof ownKeyParamsSchema>;

export type OwnKeyBody = z.infer<typeof ownKeyBodySchema>;

/** What a User may read of a stored key: never the key or its ciphertext. */
export type OwnKeyDTO = z.infer<typeof ownKeySchema>;

export type OwnKeyListDTO = z.infer<typeof ownKeyListSchema>;

/** A stored key as the repository reads it: the ciphertext is never selected. */
export type OwnKeyRow = {
  id: string;
  provider: OwnKeyProvider;
  lastFour: string;
  status: OwnKeyStatus;
  updatedAt: Date;
};

export type StoredOwnKey = { ciphertext: string; keyVersion: number; lastFour: string };
