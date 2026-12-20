import type { z } from 'zod';
import type {
  messageAllowanceSchema,
  sendMessageParamsSchema,
  sendMessageSchema,
  sentMessageSchema,
  spendAllowanceSchema,
} from '@server/modules/chat/chat.validation';

type SendMessageParams = z.infer<typeof sendMessageParamsSchema>;

export type SendMessageDTO = z.infer<typeof sendMessageSchema>;

/** The route generics of the send, for a controller or hook that reads its params and body. */
export type SendMessageRoute = { Params: SendMessageParams; Body: SendMessageDTO };

export type SentMessage = z.infer<typeof sentMessageSchema>;

/** What is left of the caller's Message allowance; `metered: false` for a verified Registered user. */
export type MessageAllowance = z.infer<typeof messageAllowanceSchema>;

/** What is left of the caller's Spend allowance; `capped: false` for a Metered user. */
export type SpendAllowance = z.input<typeof spendAllowanceSchema>;

/** Who is sending: a Guest (`isAnonymous`) may not start a Run; a Metered user may not use a Premium model. */
export type ChatUser = {
  id: string;
  isAnonymous?: boolean | null | undefined;
  emailVerified?: boolean | null | undefined;
};
