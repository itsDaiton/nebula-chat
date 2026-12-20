import type { User } from '@nebula-chat/auth';
import { env } from '@server/env';
import type { MessageAllowance } from '@server/modules/chat/chat.types';
import { messageService } from '@server/modules/message/message.service';

type AllowanceUser = Pick<User, 'id' | 'isAnonymous' | 'emailVerified'>;

/** A Guest or an unverified Registered user spends the Operator key without a Spend allowance. */
export const isMetered = (user: {
  isAnonymous?: boolean | null | undefined;
  emailVerified?: boolean | null | undefined;
}): boolean => Boolean(user.isAnonymous) || !user.emailVerified;

export const messageAllowanceService = {
  /**
   * The one place that decides whether a user is metered and how much allowance is left (ADR-0010 §4, ADR-0021).
   * `remaining` is clamped at 0, since lowering the limit can leave `used` above it.
   */
  async get(user: AllowanceUser): Promise<MessageAllowance> {
    if (!isMetered(user)) {
      return { metered: false };
    }

    const limit = env.GUEST_MESSAGE_ALLOWANCE;
    const used = await messageService.countUserMessagesByOwner(user.id);
    return { metered: true, limit, used, remaining: Math.max(0, limit - used) };
  },
};
