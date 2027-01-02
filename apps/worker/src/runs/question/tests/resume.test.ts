import { Command } from '@langchain/langgraph';
import { NotFoundError } from '@nebula-chat/errors';
import { describe, expect, it } from 'vitest';
import { resumeInput } from '@worker/runs/question/resume';

const recent = [{ id: 'answer-1', content: 'Berlin' }];

describe('resumeInput', () => {
  it('resumes with the answer text', () => {
    const input = resumeInput({ answerMessageId: 'answer-1' }, recent);

    expect(input).toBeInstanceOf(Command);
    expect(input.resume).toEqual({ answered: true, text: 'Berlin' });
  });

  it('resumes unanswered when the wait ran out', () => {
    expect(resumeInput({ answerMessageId: null }, recent).resume).toEqual({ answered: false });
  });

  it('fails when the answer Message is missing', () => {
    expect(() => resumeInput({ answerMessageId: 'gone' }, recent)).toThrow(NotFoundError);
  });
});
