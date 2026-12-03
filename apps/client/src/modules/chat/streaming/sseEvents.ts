import { replyStreamEventSchema } from '@nebula-chat/contracts';

// The names the contract gives its events, so a frame the contract does not know is never acted on.
export const SSE_EVENTS: ReadonlySet<string> = new Set(
  replyStreamEventSchema.options.map((option) => option.shape.type.value),
);
