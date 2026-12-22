import { AIMessageChunk } from '@langchain/core/messages';
import type { BaseChatModel } from '@langchain/core/language_models/chat_models';
import { describe, expect, it } from 'vitest';
import { BadRequestError } from '@nebula-chat/errors';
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

const lastChunk = (text: string, reason: string) =>
  new AIMessageChunk({ content: text, response_metadata: { normalized_finish_reason: reason } });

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

  it.each(['length', 'context_exceeded'])(
    'flags a reply the provider cut off (%s), keeping its text',
    async (reason) => {
      const model = modelOf(async function* () {
        yield chunk('half a');
        yield lastChunk('', reason);
      });

      expect(await streamModel(model, [])).toMatchObject({
        chunks: ['half a', ''],
        end: 'cutOff',
      });
    },
  );

  it('does not flag a reply that finished', async () => {
    const model = modelOf(async function* () {
      yield lastChunk('done', 'stop');
    });

    expect((await streamModel(model, [])).end).toBe('complete');
  });

  it.each(['refusal', 'content_filter'])(
    'rejects a reply the provider declined (%s) with a message for the User, still reporting its usage',
    async (reason) => {
      const model = modelOf(async function* () {
        yield chunk('partial', { input: 70, output: 5 });
        yield lastChunk('', reason);
      });
      const ended: { chunks: string[] }[] = [];

      await expect(streamModel(model, [], { onEnd: (r) => ended.push(r) })).rejects.toBeInstanceOf(
        BadRequestError,
      );

      expect(ended).toMatchObject([{ reported: { input_tokens: 70, output_tokens: 5 } }]);
    },
  );
});
