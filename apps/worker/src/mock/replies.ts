/** What one Agent was sent: its input, and the results of the tools it has called so far. */
export type AgentCall = { input: string; results: string[] };

type Usage = { input_tokens: number; output_tokens: number };

/** One tool call of a scripted Agent. */
type MockToolCall = { id: string; name: string; arguments: string };

/** What a script answers, in aimock's shape. */
export type MockReply =
  | { content: string; usage: Usage }
  | { toolCalls: MockToolCall[]; usage: Usage }
  | { error: { message: string }; status: number };

// Stated, since aimock reports none by itself; small enough that no Run nears its budget.
const USAGE: Usage = { input_tokens: 120, output_tokens: 80 };

export const text = (content: string): MockReply => ({ content, usage: USAGE });

export const toolCalls = (...calls: [name: string, id: string, args: object][]): MockReply => ({
  toolCalls: calls.map(([name, id, args]) => ({ name, id, arguments: JSON.stringify(args) })),
  usage: USAGE,
});

/** Served as an answer the provider's content filter stopped, which fails a reply at once: a job does not retry it. */
export const DECLINED = text('This mock answer is filtered.');

/** A request error, which the provider clients do not retry. */
export const refusal = (message: string): MockReply => ({ error: { message }, status: 400 });
