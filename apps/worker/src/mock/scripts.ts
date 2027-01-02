import { PROMPT_NAMES } from '@worker/llm/prompts';
import type { PromptName, Prompts } from '@worker/llm/prompts';
import type { LanguageOutput } from '@worker/agentIo/language';
import type { SessionOutput } from '@worker/agentIo/session';
import { runAgentReply } from '@worker/mock/runs';
import { refusal, text } from '@worker/mock/replies';
import type { AgentCall, MockReply } from '@worker/mock/replies';

/** The part of a provider request a script reads, as aimock normalises it. */
export type MockRequest = {
  messages: { role: string; content: string | { text?: string }[] | null }[];
};

const textOf = ({ content }: MockRequest['messages'][number]): string =>
  typeof content === 'string' ? content : (content ?? []).map((part) => part.text ?? '').join('');

const textsOf = ({ messages }: MockRequest, role: string): string[] =>
  messages.filter((message) => message.role === role).map(textOf);

const DIRECT_REPLY = [
  'This is a mock reply. It was written by hand and streamed by a fake provider inside the worker, so no LLM was called and it cost nothing.',
  'Everything else is the real thing: the provider client, the stream, the stored Message and the recorded Model call.',
].join('\n\n');

// Every prompt has an entry, so a new Agent is a type error until it has a script.
const SCRIPTS: Record<PromptName, (call: AgentCall) => MockReply> = {
  directReply: () => text(DIRECT_REPLY),
  language: ({ input }) =>
    text(
      JSON.stringify({ language: 'English', englishRestatement: input } satisfies LanguageOutput),
    ),
  session: () =>
    text(JSON.stringify({ summary: 'An earlier mock conversation.' } satisfies SessionOutput)),
  orchestrator: runAgentReply('orchestrator'),
  analyst: runAgentReply('analyst'),
  critic: runAgentReply('critic'),
  researcher: runAgentReply('researcher'),
  output: runAgentReply('output'),
};

/** Answers a request from its messages alone, never from a counter: Runs play at once, and may resume in another worker. */
export const scriptedReply =
  (prompts: Prompts) =>
  (request: MockRequest): MockReply => {
    const [system] = textsOf(request, 'system');
    const agent = PROMPT_NAMES.find((name) => prompts[name] === system);
    if (!agent) return refusal('No Agent has this system prompt, so no mock script answers it.');
    return SCRIPTS[agent]({
      input: textsOf(request, 'user').at(-1) ?? '',
      results: textsOf(request, 'tool'),
    });
  };
