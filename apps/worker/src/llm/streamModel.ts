import type { BaseChatModel } from '@langchain/core/language_models/chat_models';
import { mergeUsageMetadata } from '@langchain/core/messages';
import type { BaseMessage, UsageMetadata } from '@langchain/core/messages';
import type { RunnableConfig } from '@langchain/core/runnables';

export type StreamedModel = { chunks: string[]; reported: UsageMetadata | undefined };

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
  const streamed: StreamedModel = { chunks: [], reported: undefined };
  try {
    for await (const chunk of await model.stream(messages, config)) {
      streamed.chunks.push(chunk.text);
      onToken?.(chunk.text);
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
  return streamed;
};
