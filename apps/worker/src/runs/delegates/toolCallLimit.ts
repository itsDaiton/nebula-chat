import { toolCallLimitMiddleware } from 'langchain';
import type { AgentMiddleware } from 'langchain';

// Refuses the calls in one reply that would pass the cap. Its zod v3 state schema fails our
// exactOptionalPropertyTypes, hence the casts.
export const toolCallLimit = (runLimit: number): AgentMiddleware =>
  toolCallLimitMiddleware({
    runLimit,
    exitBehavior: 'continue',
  } as never) as unknown as AgentMiddleware;
