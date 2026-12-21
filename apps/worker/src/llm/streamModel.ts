import type { BaseChatModel } from '@langchain/core/language_models/chat_models';
import { mergeUsageMetadata } from '@langchain/core/messages';
import type { BaseMessage, UsageMetadata } from '@langchain/core/messages';
import type { RunnableConfig } from '@langchain/core/runnables';
import { BadRequestError } from '@nebula-chat/errors';
import { REPLY_DECLINED_MESSAGE } from '@worker/replies/replyCopy';

export type StreamedModel = {
  chunks: string[];
  reported: UsageMetadata | undefined;
  /** The provider ended the reply at a token limit, so its text is incomplete. */
  cutOff: boolean;
};

// LangChain's provider-neutral finish reasons.
const CUT_OFF_REASONS: unknown[] = ['length', 'context_exceeded'];
const DECLINED_REASONS: unknown[] = ['refusal', 'content_filter'];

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
  const streamed: StreamedModel = { chunks: [], reported: undefined, cutOff: false };
  let declined = false;
  try {
    for await (const chunk of await model.stream(messages, config)) {
      streamed.chunks.push(chunk.text);
      onToken?.(chunk.text);
      const finishReason = chunk.response_metadata['normalized_finish_reason'];
      if (CUT_OFF_REASONS.includes(finishReason)) streamed.cutOff = true;
      if (DECLINED_REASONS.includes(finishReason)) declined = true;
      if (chunk.usage_metadata) {
        streamed.reported = mergeUsageMetadata(streamed.reported, chunk.usage_metadata);
      }
    }
  } catch (error) {
    // Some providers reject with a bare value; callers read `.message`.
    throw error instanceof Error ? error : new Error(String(error));
  } finally {
    onEnd?.(streamed);
  }
  // A declined reply arrives as a normal response, and any text before the refusal is not an answer.
  if (declined) throw new BadRequestError(REPLY_DECLINED_MESSAGE);
  return streamed;
};
