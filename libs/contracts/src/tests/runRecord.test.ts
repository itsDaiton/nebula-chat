import { describe, expect, it } from 'vitest';
import { briefSchema, languageOutputSchema, stepPayloadSchemas } from '../runRecord';

describe('briefSchema', () => {
  it('accepts a Brief whose Intake Agents both answered', () => {
    const brief = {
      language: { language: 'English', englishRestatement: 'Keep BullMQ?' },
      session: { summary: 'Choosing a queue' },
      missing: [],
    };

    expect(briefSchema.parse(brief)).toEqual(brief);
  });

  it('accepts a Brief with a failed Agent as null and lists it as missing', () => {
    const brief = { language: null, session: null, missing: ['language', 'session'] };

    expect(briefSchema.parse(brief)).toEqual(brief);
  });

  it('rejects an empty language, which the Language Agent never persists', () => {
    expect(languageOutputSchema.safeParse({ language: '', englishRestatement: 'x' }).success).toBe(
      false,
    );
  });
});

describe('stepPayloadSchemas', () => {
  it('has an input and a nullable output for every phase', () => {
    for (const phase of ['intake', 'orchestrator', 'delegate', 'tool', 'output'] as const) {
      expect(stepPayloadSchemas[phase].output.safeParse(null).success).toBe(true);
    }
  });

  it('reads a tool call input as either a search query or a URL', () => {
    expect(stepPayloadSchemas.tool.input.safeParse({ query: 'bullmq' }).success).toBe(true);
    expect(stepPayloadSchemas.tool.input.safeParse({ url: 'https://example.com' }).success).toBe(
      true,
    );
    expect(stepPayloadSchemas.tool.input.safeParse({ other: 1 }).success).toBe(false);
  });
});
