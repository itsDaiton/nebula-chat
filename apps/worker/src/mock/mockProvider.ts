import { MOCK_SCRIPTS } from '@worker/mock/scripts';

/** The fake OpenAI and Anthropic API a mock reply is sent to (ADR-0046). */
export type MockProvider = {
  /** The fake's origin; the first call starts it. */
  baseUrl: () => Promise<string>;
  stop: () => Promise<void>;
};

type RunningServer = { url: string; stop: () => Promise<void> };

const start = async (): Promise<RunningServer> => {
  // Loaded here, so a worker that never serves a mock reply never loads it.
  const { LLMock } = await import('@copilotkit/aimock');
  const server = new LLMock({
    host: '127.0.0.1',
    port: 0,
    // Milliseconds between chunks, so the reply visibly streams.
    latency: 20,
    // The journal keeps whole requests, Message content included; one is the least it takes.
    journalMaxEntries: 1,
  });
  server.on({}, MOCK_SCRIPTS['direct-reply']);
  await server.start();
  return server;
};

export const createMockProvider = (): MockProvider => {
  let running: Promise<RunningServer> | undefined;
  return {
    baseUrl: async () => {
      running ??= start();
      try {
        return (await running).url;
      } catch (error) {
        // The next mock reply tries again.
        running = undefined;
        throw error;
      }
    },
    stop: async () => {
      const server = await running?.catch(() => undefined);
      running = undefined;
      await server?.stop();
    },
  };
};
