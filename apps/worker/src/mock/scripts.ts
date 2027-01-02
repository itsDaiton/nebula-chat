import type { MockScenarioId } from '@nebula-chat/contracts';

/** What a scenario answers. Usage is stated, since aimock reports none by itself and the call would record zero tokens. */
export type MockScript = {
  content: string;
  usage: { input_tokens: number; output_tokens: number };
};

export const MOCK_SCRIPTS: Record<MockScenarioId, MockScript> = {
  'direct-reply': {
    content: [
      'This is a mock reply. It was written by hand and streamed by a fake provider inside the worker, so no LLM was called and it cost nothing.',
      'Everything else is the real thing: the provider client, the stream, the stored Message and the recorded Model call.',
    ].join('\n\n'),
    usage: { input_tokens: 120, output_tokens: 80 },
  },
};
