import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { captureSpans } from '@nebula-chat/otel/testing';
import { callModel } from '@worker/llm/callModel';
import { llmConcurrencyLimiter } from '@worker/llm/concurrencyLimiter';

const spans = captureSpans();
afterAll(() => spans.stop());
beforeEach(() => spans.reset());

const target = { provider: 'openai', model: 'gpt-4o-mini' } as const;

describe('callModel', () => {
  it('runs the call in a concurrency slot', async () => {
    const active = await callModel(target, async () => llmConcurrencyLimiter.activeCount);

    expect(active).toBe(1);
  });

  it('opens one client span named for the model, with the provider and model attributes', async () => {
    await callModel(target, async () => undefined);

    const [span] = spans.spans();
    expect(span?.name).toBe('chat gpt-4o-mini');
    expect(span?.attributes).toMatchObject({
      'gen_ai.operation.name': 'chat',
      'gen_ai.provider.name': 'openai',
      'gen_ai.request.model': 'gpt-4o-mini',
    });
  });

  it('returns the call result and rethrows its failure', async () => {
    await expect(callModel(target, async () => 7)).resolves.toBe(7);
    await expect(
      callModel(target, () => Promise.reject(new Error('provider down'))),
    ).rejects.toThrow('provider down');
  });
});
