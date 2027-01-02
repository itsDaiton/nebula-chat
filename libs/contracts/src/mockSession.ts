import type { ReplyMode } from './statuses';

// Mock Sessions (GLOSSARY.md, ADR-0046): the server decides who may start one, the worker plays its script.

/** Who may start a Mock Session: nobody, an acting Admin, or everybody because every Session is one. */
export const MOCK_MODES = ['off', 'admin', 'only'] as const;

export type MockMode = (typeof MOCK_MODES)[number];

/** The scripted replies a Mock Session can play, each picked by its prompt. */
export const MOCK_SCENARIOS = [
  {
    id: 'direct-reply',
    label: 'Normal reply',
    replyMode: 'direct',
    prompt: 'Show me a normal reply',
  },
  {
    id: 'run',
    label: 'Normal Run',
    replyMode: 'run',
    prompt: 'Show me a normal Run',
  },
  {
    id: 'run-web',
    label: 'Web research',
    replyMode: 'run',
    prompt: 'Show me a Run that searches the web',
  },
  {
    id: 'run-question',
    label: 'Clarifying question',
    replyMode: 'run',
    prompt: 'Show me a Run that asks me a question',
  },
  {
    id: 'run-partial',
    label: 'One failing Agent',
    replyMode: 'run',
    prompt: 'Show me a Run with a failing Agent',
  },
  {
    id: 'run-failed',
    label: 'Failed Run',
    replyMode: 'run',
    prompt: 'Show me a Run that fails',
  },
] as const satisfies readonly { id: string; label: string; replyMode: ReplyMode; prompt: string }[];

type MockScenario = (typeof MOCK_SCENARIOS)[number];

export type MockScenarioId = MockScenario['id'];

/** The scenarios one Reply mode plays. */
export type MockScenarioIdIn<M extends ReplyMode> = Extract<MockScenario, { replyMode: M }>['id'];
