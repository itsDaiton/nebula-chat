import { text } from 'node:stream/consumers';
import { z } from 'zod';
import type { Prompts } from '@worker/llm/prompts';
import { extractPages, MOCK_PAGES } from '@worker/mock/pages';
import { DECLINED } from '@worker/mock/replies';
import { scriptedReply } from '@worker/mock/scripts';

/** The fake OpenAI, Anthropic and Tavily API a mock reply is sent to (ADR-0046). */
export type MockProvider = {
  /** The fake's origin; the first call starts it. */
  baseUrl: () => Promise<string>;
  stop: () => Promise<void>;
};

type RunningServer = { url: string; stop: () => Promise<void> };

const extractRequestSchema = z.object({ urls: z.array(z.string()) });

const start = async (prompts: Prompts): Promise<RunningServer> => {
  // Loaded here, so a worker that never serves a mock reply never loads it.
  const { LLMock } = await import('@copilotkit/aimock');
  const server = new LLMock({
    host: '127.0.0.1',
    port: 0,
    // Milliseconds between chunks, so the reply visibly streams.
    latency: 20,
    // The journal keeps whole requests, Message content included; one is the least it takes.
    journalMaxEntries: 1,
    enableMisbehavior: true,
  });
  const reply = scriptedReply(prompts);
  server.on({ predicate: (request) => reply(request) === DECLINED }, DECLINED, {
    misbehavior: 'content-filter',
  });
  server.on({}, reply);
  server.onSearch(
    /.*/,
    MOCK_PAGES.map(({ title, url, content }) => ({ title, url, content })),
  );
  // aimock answers Tavily's search itself, but has no extract.
  server.mount('/extract', {
    handleRequest: async (req, res) => {
      const { urls } = extractRequestSchema.parse(JSON.parse(await text(req)));
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify(extractPages(urls)));
      return true;
    },
  });
  await server.start();
  return server;
};

export const createMockProvider = (prompts: Prompts): MockProvider => {
  let running: Promise<RunningServer> | undefined;
  return {
    baseUrl: async () => {
      running ??= start(prompts);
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
