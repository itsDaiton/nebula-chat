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

  // As `@langchain/openai` yields a Responses API stream: content blocks, the finish and usage on the last chunk.
  const responsesChunk = (
    content: { type: string; text?: string; reasoning?: string }[],
    metadata: Record<string, unknown> = {},
  ) =>
    new AIMessageChunk({ content, response_metadata: { model_provider: 'openai', ...metadata } });

  it('emits only the text of a Responses API stream, never its reasoning, and keeps the reasoning count', async () => {
    const model = modelOf(async function* () {
      yield responsesChunk([]);
      yield responsesChunk([{ type: 'reasoning', reasoning: 'let me think' }]);
      yield responsesChunk([{ type: 'text', text: 'Hel' }]);
      yield responsesChunk([{ type: 'text', text: 'lo' }]);
      yield Object.assign(responsesChunk([], { normalized_finish_reason: 'stop' }), {
        usage_metadata: {
          input_tokens: 10,
          output_tokens: 9,
          total_tokens: 19,
          output_token_details: { reasoning: 7 },
        },
      });
    });
    const tokens: string[] = [];

    const result = await streamModel(model, [], { onToken: (t) => tokens.push(t) });

    expect(tokens).toEqual(['Hel', 'lo']);
    expect(result.chunks.join('')).toBe('Hello');
    expect(result.reported?.output_token_details).toEqual({ reasoning: 7 });
  });

  it('rejects a provider stream that broke off with no finish reason, as a failed response does', async () => {
    const model = modelOf(async function* () {
      yield responsesChunk([{ type: 'text', text: 'half a' }]);
    });

    await expect(streamModel(model, [])).rejects.toThrow(/before the reply was finished/);
  });

  it('reports a stopped stream as stopped, not as broken off', async () => {
    const controller = new AbortController();
    const model = modelOf(async function* () {
      yield responsesChunk([{ type: 'text', text: 'half a' }]);
      controller.abort();
    });

    await expect(
      streamModel(model, [], { config: { signal: controller.signal } }),
    ).rejects.toMatchObject({ name: 'AbortError' });
  });
});
