import { get } from 'node:http';
import { afterEach, describe, expect, it } from 'vitest';
import { loadPrompts } from '@worker/llm/prompts';
import { createMockProvider } from '@worker/mock/provider';

const provider = createMockProvider(loadPrompts());
afterEach(() => provider.stop());

describe('the mock provider', () => {
  const reachable = (url: string) =>
    new Promise<boolean>((resolve) => {
      get(url, (res) => {
        res.resume();
        resolve(true);
      }).on('error', () => resolve(false));
    });

  it('listens on loopback, is shared by replies that start together, and stops', async () => {
    const [first, second] = await Promise.all([provider.baseUrl(), provider.baseUrl()]);

    expect(first).toBe(second);
    expect(new URL(first).hostname).toBe('127.0.0.1');
    expect(await reachable(first)).toBe(true);

    await provider.stop();
    expect(await reachable(first)).toBe(false);
  });

  it('stops without ever having started', async () => {
    await expect(createMockProvider(loadPrompts()).stop()).resolves.toBeUndefined();
  });
});
