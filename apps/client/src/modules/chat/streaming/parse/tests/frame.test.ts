import { describe, expect, it } from 'vitest';
import { parseFrame } from '@/modules/chat/streaming/parse/frame';
import { resources } from '@/resources';

const STEP_ID = '11111111-1111-4111-8111-111111111111';
const PLAN_ID = '22222222-2222-4222-8222-222222222222';
const started = {
  stepId: STEP_ID,
  attempt: 1,
  phase: 'delegate',
  agent: 'analyst',
  label: 'Analysing',
  turn: 2,
  parentStepId: PLAN_ID,
};

const frame = (event: string, data: unknown) => parseFrame({ event, data: JSON.stringify(data) });

describe('parseFrame', () => {
  it('reads the event the frame names, with its data as the contract defines it', () => {
    expect(frame('token', { token: 'Hi', extra: 1 })).toEqual({ type: 'token', token: 'Hi' });
    expect(frame('step-started', started)).toEqual({ type: 'step-started', ...started });
  });

  it.each([
    ['token', {}],
    ['step-started', { stepId: STEP_ID }],
    ['step-started', { ...started, phase: 'warp' }],
    ['step-started', { ...started, turn: undefined }],
    ['step-finished', { stepId: STEP_ID, status: 'running' }],
    ['run-finished', { runId: PLAN_ID, status: 'waiting' }],
    ['run-waiting', { runId: PLAN_ID, question: 'Which?' }],
    ['usage', null],
  ])('drops a malformed %s', (event, data) => {
    expect(frame(event, data)).toBeNull();
  });

  it('drops an event the contract does not know, which stops arbitrary frames being acted on', () => {
    expect(frame('heartbeat', {})).toBeNull();
  });

  it('drops data that is not JSON', () => {
    expect(parseFrame({ event: 'token', data: 'nope' })).toBeNull();
  });

  it('still ends a reply on an unreadable end, and fails it on an unreadable error', () => {
    expect(frame('end', { reason: 'later' })).toEqual({ type: 'end' });
    expect(frame('error', null)).toMatchObject({
      type: 'error',
      message: resources.chat.streamError,
    });
  });
});
