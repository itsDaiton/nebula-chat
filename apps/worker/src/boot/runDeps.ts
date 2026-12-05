import { env } from '@worker/env';
import { webFetchTool } from '@worker/tools/webFetch';
import { webSearchTool } from '@worker/tools/webSearch';
import type { RunDeps } from '@worker/runs/executeRun';

const WEB_SEARCH_MAX_RESULTS = 5;

export const runToolbox = (): RunDeps['toolbox'] => ({
  web_search: webSearchTool({
    apiKey: env.TAVILY_API_KEY,
    keyless: env.TAVILY_KEYLESS,
    fetch: globalThis.fetch,
    timeoutMs: env.WEB_FETCH_TIMEOUT_MS,
    maxResults: WEB_SEARCH_MAX_RESULTS,
  }),
  web_fetch: webFetchTool({
    apiKey: env.TAVILY_API_KEY,
    keyless: env.TAVILY_KEYLESS,
    fetch: globalThis.fetch,
    timeoutMs: env.WEB_FETCH_TIMEOUT_MS,
    maxChars: env.WEB_FETCH_MAX_CHARS,
  }),
});

export const runLimitsFromEnv = (): RunDeps['limits'] => ({
  turnCap: env.RUN_TURN_CAP,
  parallelDelegates: env.RUN_PARALLEL_DELEGATES,
  tokenBudget: env.RUN_TOKEN_BUDGET,
  handoffThreshold: env.RUN_HANDOFF_THRESHOLD,
  delegateTimeoutMs: env.RUN_DELEGATE_TIMEOUT_MS,
  delegateToolCallCap: env.RUN_DELEGATE_TOOL_CALL_CAP,
});
