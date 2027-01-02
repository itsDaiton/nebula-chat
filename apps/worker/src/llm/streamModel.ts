import type { BaseChatModel } from '@langchain/core/language_models/chat_models';
import { mergeUsageMetadata } from '@langchain/core/messages';
import type { AIMessageChunk, BaseMessage, UsageMetadata } from '@langchain/core/messages';
import type { RunnableConfig } from '@langchain/core/runnables';
import { BadRequestError } from '@nebula-chat/errors';
import { usageOf } from '@worker/llm/callUsage';

const REPLY_DECLINED_MESSAGE =
  'The Model declined to answer this message. Rephrase it or choose another Model.';

export type StreamedModel = {
  chunks: string[];
  reported: UsageMetadata | undefined;
  /** `cutOff` at a token limit, so the text is incomplete; `declined` when the provider refused. */
  end: StreamEnd;
};

type StreamEnd = 'complete' | 'cutOff' | 'declined';

// LangChain's provider-neutral finish reasons; any other is a complete reply.
const STREAM_ENDS: Partial<Record<string, StreamEnd>> = {
  length: 'cutOff',
  context_exceeded: 'cutOff',
  refusal: 'declined',
  content_filter: 'declined',
};

const nextEnd = (end: StreamEnd, { response_metadata: metadata }: AIMessageChunk): StreamEnd =>
  STREAM_ENDS[String(metadata['normalized_finish_reason'])] ?? end;

const addUsage = (sum: UsageMetadata | undefined, used: UsageMetadata | undefined) =>
  used ? mergeUsageMetadata(sum, used) : sum;

/** `awaited` once a provider is known to be streaming, until it says why the reply ended. */
type Finish = 'unknown' | 'awaited' | 'given';

const nextFinish = (finish: Finish, { response_metadata: metadata }: AIMessageChunk): Finish => {
  if (finish === 'given' || metadata['normalized_finish_reason'] !== undefined) return 'given';
  return metadata['model_provider'] === undefined ? finish : 'awaited';
};

// LangChain drops OpenAI's `response.failed`, so a failed reply just stops: its half text must not pass as whole.
const assertFinished = (finish: Finish, signal: AbortSignal | undefined): void => {
  signal?.throwIfAborted();
  if (finish === 'awaited') throw new Error('The stream ended before the reply was finished');
};

// `onEnd` fires once the stream ends, stopped or failed too, so what a cut-off call used is still reported.
export const streamModel = async (
  model: BaseChatModel,
  messages: BaseMessage[],
  {
    config,
    onToken,
    onEnd,
  }: {
    config?: RunnableConfig;
    onToken?: (token: string) => void;
    onEnd?: (streamed: StreamedModel) => void;
  } = {},
): Promise<StreamedModel> => {
  const streamed: StreamedModel = { chunks: [], reported: undefined, end: 'complete' };
  let finish: Finish = 'unknown';
  try {
    for await (const chunk of await model.stream(messages, config)) {
      streamed.chunks.push(chunk.text);
      // Reasoning, tool and lifecycle chunks have no text.
      if (chunk.text) onToken?.(chunk.text);
      finish = nextFinish(finish, chunk);
      streamed.end = nextEnd(streamed.end, chunk);
      streamed.reported = addUsage(streamed.reported, usageOf(chunk));
    }
    assertFinished(finish, config?.signal);
  } catch (error) {
    // Some providers reject with a bare value; callers read `.message`.
    throw error instanceof Error ? error : new Error(String(error));
  } finally {
    onEnd?.(streamed);
  }
  // A declined reply arrives as a normal response, and any text before the refusal is not an answer.
  if (streamed.end === 'declined') throw new BadRequestError(REPLY_DECLINED_MESSAGE);
  return streamed;
};
