import { z } from 'zod';
import { replyUsageSchema } from '@nebula-chat/contracts';

// Tokens, not SSE frames: the event shape belongs to contracts and the framing to the server.
const cachedReplySchema = z.object({
  tokens: z.array(z.string()).min(1),
  usage: replyUsageSchema.optional(),
});

/** A Cache entry (GLOSSARY.md): what a completed Direct reply streamed. */
export type CachedReply = z.infer<typeof cachedReplySchema>;

/** Where Cache entries live: `@nebula-chat/redis`'s `cache` in production. */
export type ReplyCache = {
  get: (key: string) => Promise<unknown>;
  set: (key: string, entry: CachedReply) => Promise<void>;
};

/** The entry under `key`; an entry in a shape this worker did not write is a miss. The cache itself fails open and logs. */
export const readCachedReply = async (
  cache: ReplyCache,
  key: string,
): Promise<CachedReply | null> => {
  const parsed = cachedReplySchema.safeParse(await cache.get(key));
  return parsed.success ? parsed.data : null;
};
