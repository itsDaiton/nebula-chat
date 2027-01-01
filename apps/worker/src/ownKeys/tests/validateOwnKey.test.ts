import { beforeEach, describe, expect, it } from 'vitest';
import { captureLogger, eventLines } from '@nebula-chat/otel/testing';
import { liveChannel, parseLiveMessage } from '@nebula-chat/redis';
import { createOwnKeyValidationProcessor } from '@worker/jobs/ownKeyValidation';
import type { ProviderKeyCheck } from '@worker/ownKeys/checkProviderKey';
import {
  cryptoFor,
  encryptOwnKey,
  generateKeyPair,
  memoryOwnKeys,
} from '@worker/ownKeys/tests/ownKeyFakes';

const ID = '66666666-6666-4666-8666-666666666666';
const USER = '11111111-1111-4111-8111-111111111111';
const SENTINEL = 'sk-validate-sentinel-0000';
const pair = generateKeyPair();

let own: ReturnType<typeof memoryOwnKeys>;
let log: ReturnType<typeof captureLogger>;
let seen: { provider: string; apiKey: string }[];
let published: { channel: string; event: unknown; status: string | undefined }[];
let publishError: Error | null;

const processor = (answer: 'valid' | 'invalid' | Error) =>
  createOwnKeyValidationProcessor({
    store: own.store,
    crypto: cryptoFor({ 1: pair }),
    check: (async (provider, apiKey) => {
      seen.push({ provider, apiKey });
      if (answer instanceof Error) throw answer;
      return answer;
    }) satisfies ProviderKeyCheck,
    pubsub: {
      publish: async (channel, message) => {
        if (publishError) throw publishError;
        const live = parseLiveMessage(message);
        const event: unknown = live?.kind === 'event' ? JSON.parse(live.event) : null;
        published.push({ channel, event, status: own.rows.get(ID)?.status });
        return 1;
      },
    },
    logger: log.logger,
  });

const stored = (provider: 'openai' | 'anthropic' = 'openai', ciphertext?: string) =>
  own.add(ID, {
    userId: USER,
    provider,
    status: 'pending',
    ciphertext: ciphertext ?? encryptOwnKey(pair.publicKey, SENTINEL),
  });

beforeEach(() => {
  own = memoryOwnKeys();
  log = captureLogger();
  seen = [];
  published = [];
  publishError = null;
});

describe('the Own key validation job', () => {
  it.each(['openai', 'anthropic'] as const)(
    'records a key its %s provider accepts as valid',
    async (provider) => {
      stored(provider);

      await processor('valid')({ id: 'j', data: { ownKeyId: ID } });

      expect(own.rows.get(ID)?.status).toBe('valid');
      expect(seen).toEqual([{ provider, apiKey: SENTINEL }]);
    },
  );

  it('records a key its provider rejects as invalid', async () => {
    stored();

    await processor('invalid')({ id: 'j', data: { ownKeyId: ID } });

    expect(own.rows.get(ID)?.status).toBe('invalid');
  });

  it('records an unreadable key as invalid without asking the provider', async () => {
    stored('openai', 'AAAA');

    await processor('valid')({ id: 'j', data: { ownKeyId: ID } });

    expect(own.rows.get(ID)?.status).toBe('invalid');
    expect(seen).toEqual([]);
  });

  it('throws when the provider cannot answer, leaving the key as it was for the retry', async () => {
    stored();

    await expect(processor(new Error('503'))({ id: 'j', data: { ownKeyId: ID } })).rejects.toThrow(
      '503',
    );
    expect(own.rows.get(ID)?.status).toBe('pending');
    expect(published).toEqual([]);
  });

  it.each(['valid', 'invalid'] as const)(
    "tells the owner's tabs once the key is stored as %s",
    async (status) => {
      stored();

      await processor(status)({ id: 'j', data: { ownKeyId: ID } });

      expect(published).toEqual([
        { channel: liveChannel(USER), event: { type: 'ownKey.changed' }, status },
      ]);
    },
  );

  it('still validates the key when its event cannot be published', async () => {
    stored();
    publishError = new Error('Redis is down');

    await processor('valid')({ id: 'j', data: { ownKeyId: ID } });

    expect(own.rows.get(ID)?.status).toBe('valid');
    expect(eventLines(log.lines, 'live.publish.failed')).toHaveLength(1);
  });

  it('does nothing for a key removed since the job was enqueued', async () => {
    await processor('valid')({ id: 'j', data: { ownKeyId: ID } });

    expect(seen).toEqual([]);
  });

  it('drops a payload that breaks the contract', async () => {
    await processor('valid')({ id: 'j', data: { ownKeyId: 'nope' } });

    expect(eventLines(log.lines, 'job.payload.rejected')).toHaveLength(1);
  });

  it('logs the outcome by id, never the key', async () => {
    stored();

    await processor('valid')({ id: 'j', data: { ownKeyId: ID } });

    expect(eventLines(log.lines, 'own_key.validated')).toHaveLength(1);
    expect(JSON.stringify(log.lines)).not.toContain(SENTINEL);
  });
});
