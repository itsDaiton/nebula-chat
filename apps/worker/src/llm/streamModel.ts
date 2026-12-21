import type { BaseChatModel } from '@langchain/core/language_models/chat_models';
import { mergeUsageMetadata } from '@langchain/core/messages';
import type { BaseMessage, UsageMetadata } from '@langchain/core/messages';
import type { RunnableConfig } from '@langchain/core/runnables';
import { BadRequestError } from '@nebula-chat/errors';
import { REPLY_DECLINED_MESSAGE } from '@worker/replies/replyCopy';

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

// LangChain infers a chunk's usage as always `undefined`; the parameter says what a provider really sends.
const addUsage = (sum: UsageMetadata | undefined, used: UsageMetadata | undefined) =>
  used ? mergeUsageMetadata(sum, used) : sum;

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
  try {
    for await (const chunk of await model.stream(messages, config)) {
      streamed.chunks.push(chunk.text);
      onToken?.(chunk.text);
      const reason: unknown = chunk.response_metadata['normalized_finish_reason'];
      streamed.end = STREAM_ENDS[String(reason)] ?? streamed.end;
      streamed.reported = addUsage(streamed.reported, chunk.usage_metadata);
    }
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
