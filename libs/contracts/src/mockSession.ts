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
] as const satisfies readonly { id: string; label: string; replyMode: ReplyMode; prompt: string }[];

export type MockScenarioId = (typeof MOCK_SCENARIOS)[number]['id'];
