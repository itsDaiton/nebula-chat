import pLimit from 'p-limit';

// Caps concurrent LLM calls across the entire process to prevent overwhelming providers.
const MAX_CONCURRENT_LLM_CALLS = 10;
export const llmConcurrencyLimiter = pLimit(MAX_CONCURRENT_LLM_CALLS);
