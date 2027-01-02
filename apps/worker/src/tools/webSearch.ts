import { tool } from '@langchain/core/tools';
import type { ToolRunnableConfig } from '@langchain/core/tools';
import { z } from 'zod';
import { requireTavily, searchTavily } from '@worker/web/tavily';
import { withDeadline } from '@worker/web/toolError';

export type WebSearchDeps = {
  /** Tavily's key; without it the tool searches keyless where allowed, else answers as not configured. */
  apiKey: string | undefined;
  /** Whether a missing key may fall back to Tavily's rate-limited keyless access. */
  keyless: boolean;
  fetch: typeof globalThis.fetch;
  /** Where Tavily is called; its own address when absent. */
  baseUrl?: string | undefined;
  timeoutMs: number;
  maxResults: number;
};

export const webSearchTool = ({ apiKey, keyless, timeoutMs, ...deps }: WebSearchDeps) =>
  tool(
    async ({ query }, config: ToolRunnableConfig): Promise<string> => {
      requireTavily({ apiKey, keyless }, 'Web search');
      const results = await withDeadline(timeoutMs, config.signal, (signal) =>
        searchTavily(query, { ...deps, apiKey }, signal),
      );
      return JSON.stringify(results);
    },
    {
      name: 'web_search',
      description:
        'Searches the web. Returns a JSON list of results, each with a title, URL and snippet. Read a promising result in full with web_fetch.',
      schema: z.object({ query: z.string().min(1).describe('What to search for, as keywords') }),
    },
  );
