import { env } from '@worker/env';
import { webFetchTool } from '@worker/tools/webFetch';
import { webSearchTool } from '@worker/tools/webSearch';
import type { RunDeps } from '@worker/runs/execute';

/** The web tools of one Run: on Tavily, or on the fake at `mockUrl`, which is never sent the real key. */
export const runToolbox: RunDeps['toolbox'] = (mockUrl) => {
  const tavily = {
    apiKey: mockUrl ? 'mock' : env.TAVILY_API_KEY,
    keyless: env.TAVILY_KEYLESS,
    fetch: globalThis.fetch,
    timeoutMs: env.WEB_FETCH_TIMEOUT_MS,
    baseUrl: mockUrl,
  };
  return {
    web_search: webSearchTool({ ...tavily, maxResults: env.WEB_SEARCH_MAX_RESULTS }),
    web_fetch: webFetchTool({ ...tavily, maxChars: env.WEB_FETCH_MAX_CHARS }),
  };
};

export const runLimitsFromEnv = (): RunDeps['limits'] => ({
  turnCap: env.RUN_TURN_CAP,
  parallelDelegates: env.RUN_PARALLEL_DELEGATES,
  tokenBudget: env.RUN_TOKEN_BUDGET,
  handoffThreshold: env.RUN_HANDOFF_THRESHOLD,
  delegateTimeoutMs: env.RUN_DELEGATE_TIMEOUT_MS,
  delegateToolCallCap: env.RUN_DELEGATE_TOOL_CALL_CAP,
});
