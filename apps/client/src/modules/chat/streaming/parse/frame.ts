import { replyStreamEventSchema } from '@nebula-chat/contracts';
import type { ReplyStreamEvent } from '@nebula-chat/contracts';
import { INTERNAL_ERROR_ENVELOPE } from '@nebula-chat/errors';
import { parseJson } from '@/modules/chat/streaming/parse/json';
import type { SseFrame } from '@/modules/chat/types/types';
import { resources } from '@/resources';

/** The event a frame carries, checked once against the contract; null when its data is not what the event promises. */
export const parseFrame = ({ event, data }: SseFrame): ReplyStreamEvent | null => {
  const result = replyStreamEventSchema.safeParse({
    ...(parseJson(data) as object | null),
    type: event,
  });
  if (result.success) return result.data;
  // A stream always finishes with `end` and an `error` always fails the reply, however their data reads.
  if (event === 'end') return { type: 'end' };
  if (event === 'error')
    return { ...INTERNAL_ERROR_ENVELOPE, type: 'error', message: resources.chat.streamError };
  return null;
};
