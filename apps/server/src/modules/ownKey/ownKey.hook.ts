import type { onRequestAsyncHookHandler } from 'fastify';
import { ownKeyStorageOffError } from '@server/modules/ownKey/ownKey.service';
import { ownKeyConfig } from '@server/ownKeyConfig';
import { perUserLimit } from '@server/utils/http/userLimit.hook';

// Each save costs a provider call to validate, so the endpoint cannot be used to probe keys.
export const ownKeyWriteLimitHook = perUserLimit({
  key: 'own-key-writes',
  limit: 10,
  action: 'save',
  subject: 'API keys',
});

// onRequest, so a server without storage turns a save away before the key is read.
export const ownKeyStorageEnabledHook: onRequestAsyncHookHandler = async () => {
  if (!ownKeyConfig) throw ownKeyStorageOffError();
};
