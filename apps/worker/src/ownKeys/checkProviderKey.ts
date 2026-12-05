import type { ModelProvider } from '@nebula-chat/contracts';
import { PROVIDERS } from '@worker/llm/providers';

/** Asks the provider whether it accepts `apiKey`; throws when it cannot tell (an outage, a rate limit), so the job retries. */
export type ProviderKeyCheck = (
  provider: ModelProvider,
  apiKey: string,
) => Promise<'valid' | 'invalid'>;

export const checkProviderKey =
  (fetchFn: typeof fetch, timeoutMs: number): ProviderKeyCheck =>
  async (provider, apiKey) => {
    const [url, init] = PROVIDERS[provider].keyCheckRequest(apiKey);
    const response = await fetchFn(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
    if (response.ok) return 'valid';
    if (response.status === 401 || response.status === 403) return 'invalid';
    throw new Error(`${provider} model list answered ${response.status}`);
  };
