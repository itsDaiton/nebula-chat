import pLimit from 'p-limit';

// Caps concurrent LLM calls across the process; worker.ts sets the cap from env at boot.
export const llmConcurrencyLimiter = pLimit(10);
