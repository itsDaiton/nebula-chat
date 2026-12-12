import { describe, expect, it } from 'vitest';
import {
  clarifyingQuestionTimeoutJobId,
  clarifyingQuestionTimeoutJobSchema,
} from '../clarifyingQuestionTimeoutJob';

const runId = '55555555-5555-4555-8555-555555555555';
const questionMessageId = '66666666-6666-4666-8666-666666666666';

describe('clarifyingQuestionTimeoutJobSchema', () => {
  it('accepts a payload of the Run ID only', () => {
    expect(clarifyingQuestionTimeoutJobSchema.parse({ runId })).toEqual({ runId });
  });

  it('accepts the question Message ID alongside the Run ID', () => {
    expect(clarifyingQuestionTimeoutJobSchema.parse({ runId, questionMessageId })).toEqual({
      runId,
      questionMessageId,
    });
  });

  it('rejects a Run ID that is not a UUID', () => {
    expect(clarifyingQuestionTimeoutJobSchema.safeParse({ runId: 'abc' }).success).toBe(false);
  });

  it('rejects a question Message ID that is not a UUID', () => {
    expect(
      clarifyingQuestionTimeoutJobSchema.safeParse({ runId, questionMessageId: 'abc' }).success,
    ).toBe(false);
  });
});

describe('clarifyingQuestionTimeoutJobId', () => {
  it('names the question, with no colon, which BullMQ rejects in ids', () => {
    expect(clarifyingQuestionTimeoutJobId(questionMessageId)).toBe(
      `clarifying-question-timeout-${questionMessageId}`,
    );
    expect(clarifyingQuestionTimeoutJobId(questionMessageId)).not.toContain(':');
  });
});
