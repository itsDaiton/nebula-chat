import { perUserLimit } from '@server/utils/perUserLimit.hook';

// Each save costs a provider call to validate, so the endpoint cannot be used to probe keys.
export const ownKeyWriteLimitHook = perUserLimit({
  key: 'own-key-writes',
  limit: 10,
  action: 'save',
  subject: 'API keys',
});
