import { z } from 'zod';

// What the worker persists for a Run and the server serves back: one definition, so a field the worker adds is read by the server.

export const languageOutputSchema = z.object({
  language: z.string().min(1).describe('The language the message is written in, by English name'),
  englishRestatement: z.string().min(1).describe('The message restated faithfully in English'),
});

export const sessionOutputSchema = z.object({
  summary: z.string().describe('What the conversation so far established for the latest message'),
});

const toolCallSchema = z.object({
  id: z.string().optional(),
  name: z.string(),
  args: z.record(z.string(), z.unknown()),
});

const transcriptMessageSchema = z.object({
  type: z.string(),
  content: z.string(),
  toolCalls: z.array(toolCallSchema).max(100).optional(),
  toolCallId: z.string().optional(),
});

export const briefSchema = z.object({
  language: languageOutputSchema
    .nullable()
    .describe('The Language Agent’s output; null when it failed'),
  session: sessionOutputSchema
    .nullable()
    .describe('The Session Agent’s output; null when it failed'),
  missing: z.array(z.string()).max(10).describe('The Intake Agents that failed'),
  skipped: z
    .array(z.string())
    .max(10)
    .optional()
    .describe('The Intake Agents that had nothing to do; absent on Briefs saved earlier'),
});

const modelCallParametersSchema = z.object({
  temperature: z.number().optional(),
  maxTokens: z.number().int().optional(),
});

const modelCallInputShape = {
  model: z.string(),
  parameters: modelCallParametersSchema,
  system: z.string().describe('The system prompt the Agent was sent'),
};

const humanInputShape = { ...modelCallInputShape, human: z.string() };

/** The `input` and `output` a Step records, by phase; `output` is null until the Step completes. */
export const stepPayloadSchemas = {
  intake: {
    input: z.object(humanInputShape).describe('Everything the Agent was sent'),
    output: z.union([languageOutputSchema, sessionOutputSchema]).nullable(),
  },
  orchestrator: {
    input: z
      .object({ ...modelCallInputShape, messages: z.array(transcriptMessageSchema).max(1000) })
      .describe('Everything the Orchestrator was sent'),
    output: z
      .object({ content: z.string(), toolCalls: z.array(toolCallSchema).max(100) })
      .nullable(),
  },
  delegate: {
    input: z
      .object({ ...modelCallInputShape, toolCallId: z.string(), task: z.string() })
      .describe('Everything the delegate was sent'),
    output: z.object({ result: z.string() }).nullable(),
  },
  tool: {
    input: z
      .union([z.object({ query: z.string() }), z.object({ url: z.string() })])
      .describe('The arguments of the tool call'),
    output: z.object({ result: z.string() }).nullable(),
  },
  output: {
    input: z.object(humanInputShape).describe('Everything the Output Agent was sent'),
    output: z.object({ answer: z.string() }).nullable(),
  },
};

export type LanguageOutput = z.infer<typeof languageOutputSchema>;
export type SessionOutput = z.infer<typeof sessionOutputSchema>;
