import { AIMessageChunk } from '@langchain/core/messages';
import type { BaseChatModel } from '@langchain/core/language_models/chat_models';
import { describe, expect, it } from 'vitest';
import { streamModel } from '@worker/llm/streamModel';

const chunk = (text: string, usage?: { input: number; output: number }) =>
  Object.assign(new AIMessageChunk(text), {
    ...(usage && {
      usage_metadata: {
        input_tokens: usage.input,
        output_tokens: usage.output,
        total_tokens: usage.input + usage.output,
      },
    }),
  });

const modelOf = (chunks: () => AsyncGenerator<AIMessageChunk>) =>
  ({ stream: async () => chunks() }) as unknown as BaseChatModel;

describe('streamModel', () => {
  it('hands each token on and ends with the text and the merged provider usage', async () => {
    const model = modelOf(async function* () {
      yield chunk('a', { input: 70, output: 1 });
      yield chunk('b', { input: 0, output: 19 });
    });
    const tokens: string[] = [];

    const result = await streamModel(model, [], { onToken: (t) => tokens.push(t) });

    expect(tokens).toEqual(['a', 'b']);
    expect(result.chunks).toEqual(['a', 'b']);
    expect(result.reported).toMatchObject({ input_tokens: 70, output_tokens: 20 });
  });

  it('still reports what streamed when the stream fails midway', async () => {
    const model = modelOf(async function* () {
      yield chunk('a', { input: 70, output: 1 });
      throw new Error('upstream 529');
    });
    const ended: { chunks: string[] }[] = [];

    await expect(streamModel(model, [], { onEnd: (r) => ended.push(r) })).rejects.toThrow(
      'upstream 529',
    );

    expect(ended).toMatchObject([{ chunks: ['a'], reported: { input_tokens: 70 } }]);
  });

  it('rejects with an Error even when the provider rejected with a bare value', async () => {
    const model = {
      stream: async () => Promise.reject('rate limited'),
    } as unknown as BaseChatModel;

    await expect(streamModel(model, [])).rejects.toThrow(new Error('rate limited'));
  });
});
