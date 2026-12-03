import { createHash } from 'node:crypto';
import type { StepPhase } from '@nebula-chat/contracts';

// A UUID v5-style hash of the id's inputs, so a node re-run on resume finds its own row. Changing
// what is hashed orphans the rows of Runs in flight.
const derivedId = (runId: string, scope: string, key: string): string => {
  const hex = createHash('sha1').update(`${runId}:${scope}:${key}`).digest('hex');
  const variant = ((parseInt(hex[16]!, 16) & 0x3) | 0x8).toString(16);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-5${hex.slice(13, 16)}-${variant}${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
};

/** A Step an Agent runs once per Run, such as an Intake or Output Agent. */
export const agentStepId = (runId: string, phase: StepPhase, agentName: string): string =>
  derivedId(runId, phase, agentName);

export const turnStepId = (runId: string, turn: number): string =>
  derivedId(runId, 'orchestrator', `turn:${turn}`);

/** The tool-call id is checkpointed with the Orchestrator's reply, so a re-run finds its Step. */
export const delegateStepId = (runId: string, toolCallId: string): string =>
  derivedId(runId, 'delegate', toolCallId);

export const toolStepId = (runId: string, toolCallId: string): string =>
  derivedId(runId, 'tool', toolCallId);

/** The Message that carries a Clarifying question. */
export const questionMessageId = (runId: string, toolCallId: string): string =>
  derivedId(runId, 'orchestrator', `ask:${toolCallId}`);

/** The reply stream of a resume nobody asked for: the answer is persisted under it, and nobody reads it. */
export const timeoutStreamId = (runId: string): string =>
  derivedId(runId, 'orchestrator', 'timeout');
