import type { OwnKeyProvider } from '@nebula-chat/contracts';
import { NotFoundError } from '@nebula-chat/errors';
import { encryptOwnKey } from '@server/modules/ownKey/ownKey.crypto';
import { ownKeyRepository } from '@server/modules/ownKey/ownKey.repository';
import type { OwnKeyDTO, OwnKeyListDTO, OwnKeyRow } from '@server/modules/ownKey/ownKey.types';
import { ownKeyConfig } from '@server/ownKeyConfig';
import { enqueueOwnKeyValidation } from '@server/queue/ownKeyValidation';
import type { RequestLogger } from '@server/utils/http/requestLogger';

const toDTO = ({ provider, lastFour, status, updatedAt }: OwnKeyRow): OwnKeyDTO => ({
  provider,
  lastFour,
  status,
  updatedAt,
});

/** What a save gets while Own key storage is switched off. */
export const ownKeyStorageOffError = () => new NotFoundError('Own key storage');

const requireConfig = () => {
  if (!ownKeyConfig) throw ownKeyStorageOffError();
  return ownKeyConfig;
};

export const ownKeyService = {
  async list(userId: string): Promise<OwnKeyListDTO> {
    const rows = await ownKeyRepository.list(userId);
    return { enabled: ownKeyConfig !== null, keys: rows.map(toDTO) };
  },

  /** Encrypts to the worker public key, stores the ciphertext and has the worker validate it; the plaintext goes nowhere else. */
  async save(
    userId: string,
    provider: OwnKeyProvider,
    key: string,
    logger: RequestLogger,
  ): Promise<OwnKeyDTO> {
    const config = requireConfig();
    const row = await ownKeyRepository.save(userId, provider, {
      ciphertext: encryptOwnKey(key, config.publicKey),
      keyVersion: config.version,
      lastFour: key.slice(-4),
    });
    await enqueueOwnKeyValidation({ ownKeyId: row.id }, logger);
    return toDTO(row);
  },

  /** Succeeds when there is none, and works with storage off. */
  async remove(userId: string, provider: OwnKeyProvider): Promise<void> {
    await ownKeyRepository.remove(userId, provider);
  },
};
