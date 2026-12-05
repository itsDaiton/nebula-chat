import { ToolMessage } from '@langchain/core/messages';

/** A tool call that did not run or failed, handed back to the model as an error result. */
export const errorToolMessage = (toolCall: { id?: string; name: string }, content: string) =>
  new ToolMessage({
    content,
    tool_call_id: toolCall.id ?? '',
    name: toolCall.name,
    status: 'error',
  });
