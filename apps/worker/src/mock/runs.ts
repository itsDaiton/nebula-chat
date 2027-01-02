import { MOCK_SCENARIOS } from '@nebula-chat/contracts';
import type { MockScenarioIdIn } from '@nebula-chat/contracts';
import { userMessageIn } from '@worker/agentIo/userMessage';
import { MOCK_PAGES } from '@worker/mock/pages';
import { DECLINED, refusal, text, toolCalls } from '@worker/mock/replies';
import type { AgentCall, MockReply } from '@worker/mock/replies';
import { ASK_USER, UNANSWERED } from '@worker/runs/question/askUser';

type RunScenarioId = MockScenarioIdIn<'run'>;
type Delegate = 'analyst' | 'critic' | 'researcher';
type RunAgent = Delegate | 'orchestrator' | 'output';

/** One scenario: what each Agent it uses answers, given its tools' results so far. */
type RunScript = Record<'orchestrator' | 'output', (call: AgentCall) => MockReply> &
  Partial<Record<Delegate, (call: AgentCall) => MockReply>>;

const SCENARIOS = MOCK_SCENARIOS.filter((scenario) => scenario.replyMode === 'run');

// A delegate sees only its task, so the task names the scenario.
const tagOf = (id: RunScenarioId): string => `[Mock scenario: ${id}]`;

/** Delegates to `names` in one turn, then hands off once their results are in. */
const delegating =
  (id: RunScenarioId, ...names: Delegate[]): RunScript['orchestrator'] =>
  ({ results }) =>
    results.length > 0
      ? text(`Findings of the mock Run:\n\n${results.join('\n\n')}`)
      : toolCalls(
          ...names.map((name): [string, string, object] => [
            name,
            `call_${name}`,
            { task: `${tagOf(id)} Do the ${name}'s part of the work.` },
          ]),
        );

const analysis = () => text('The analyst worked through the made-up problem and found it sound.');

const SOURCES = MOCK_PAGES.map(({ title, url }) => `- [${title}](${url})`).join('\n');

const RUN_SCRIPTS: Record<RunScenarioId, RunScript> = {
  run: {
    orchestrator: delegating('run', 'analyst', 'critic'),
    analyst: analysis,
    critic: () => text('The critic reviewed the made-up work and has no objection.'),
    output: () =>
      text(
        'This is the answer of a mock Run. An analyst and a critic worked on it side by side, every step was scripted, and it cost nothing.',
      ),
  },
  'run-web': {
    orchestrator: delegating('run-web', 'researcher'),
    researcher: ({ results }) => {
      if (results.length === 0) {
        return toolCalls(['web_search', 'call_search', { query: 'mock field guide' }]);
      }
      if (results.length === 1) {
        return toolCalls(
          ...MOCK_PAGES.map(({ url }, index): [string, string, object] => [
            'web_fetch',
            `call_fetch_${index + 1}`,
            { url },
          ]),
        );
      }
      return text(`Both pages agree.\n\n${SOURCES}`);
    },
    output: () =>
      text(
        `This is the answer of a mock Run that searched the web and read two pages. Neither page exists.\n\nSources:\n\n${SOURCES}`,
      ),
  },
  'run-question': {
    orchestrator: ({ results: [answer] }) => {
      if (answer === undefined) {
        return toolCalls([
          ASK_USER,
          'call_question',
          { question: 'Would you like a short answer or a long one?' },
        ]);
      }
      return text(answer === UNANSWERED ? 'There was no answer to the question.' : answer);
    },
    output: ({ input }) => {
      const answer = /The user answered: (.+)/.exec(input)?.[1];
      return text(
        answer
          ? `This is the answer of a mock Run that asked you a question first. You answered: ${answer}`
          : 'This is the answer of a mock Run that asked you a question and got no answer, so it carried on without one.',
      );
    },
  },
  'run-partial': {
    orchestrator: delegating('run-partial', 'analyst', 'critic'),
    analyst: analysis,
    critic: () => refusal('This mock Agent fails on purpose.'),
    output: () =>
      text(
        'This is the answer of a mock Run whose critic failed on purpose, so it rests on the analyst alone.',
      ),
  },
  'run-failed': {
    orchestrator: delegating('run-failed', 'analyst'),
    analyst: analysis,
    output: () => DECLINED,
  },
};

const normalised = (prompt: string): string => prompt.trim().toLowerCase();

/** The scenario whose prompt the User sent; any other text plays the normal Run. */
const scenarioAsked = (message: string): RunScenarioId =>
  SCENARIOS.find(({ prompt }) => normalised(prompt) === normalised(message))?.id ?? 'run';

const scenarioOf = (agent: RunAgent, input: string): RunScenarioId | undefined =>
  agent === 'orchestrator' || agent === 'output'
    ? scenarioAsked(userMessageIn(input))
    : SCENARIOS.find(({ id }) => input.startsWith(tagOf(id)))?.id;

/** What `agent` answers in the scenario its input names. */
export const runAgentReply =
  (agent: RunAgent) =>
  (call: AgentCall): MockReply => {
    const id = scenarioOf(agent, call.input);
    const script = id && RUN_SCRIPTS[id][agent];
    return script?.(call) ?? refusal(`The ${agent} Agent has no mock script for its input.`);
  };
