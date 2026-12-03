import type {
  RawReplyDefaultExpression,
  RawRequestDefaultExpression,
  RawServerDefault,
  preHandlerAsyncHookHandler,
} from 'fastify';
import { SpendAllowanceReachedError } from '@nebula-chat/errors';
import { spendAllowanceService } from '@server/modules/chat/chat.spendAllowance.service';
import type { SendMessageRoute } from '@server/modules/chat/chat.types';
import { providersOf, selectOwnKeys } from '@server/modules/ownKey/ownKey.selection';
import { runRepository } from '@server/modules/run/run.repository';
import { sessionRepository } from '@server/modules/session/session.repository';
import { getSessionData } from '@server/plugins/authGate/sessionData';

/**
 * Rejects a verified user who has spent the month's allowance with 403 `SpendAllowanceReached` before anything is persisted.
 * A Message answering a waiting Run, or a reply with a valid Own key for every provider it calls, passes.
 */
export const spendAllowanceHook: preHandlerAsyncHookHandler<
  RawServerDefault,
  RawRequestDefaultExpression,
  RawReplyDefaultExpression,
  SendMessageRoute
> = async (req) => {
  const { user } = getSessionData(req);
  const allowance = await spendAllowanceService.get(user);
  if (!allowance.capped || allowance.remaining > 0) return;

  const { sessionId } = req.params;
  const waiting = await runRepository.findWaiting({ sessionId, userId: user.id });
  if (waiting.length > 0) return;

  // Owner-scoped; a missing Session is left for the send to answer 404.
  const session = await sessionRepository.findOwned(sessionId, user.id);
  if (session) {
    const { model } = req.body;
    const providers = providersOf({ model: model ?? session.model, replyMode: session.replyMode });
    if ((await selectOwnKeys(user.id, providers)).exempt) return;
  }

  throw new SpendAllowanceReachedError(new Date(allowance.resetsAt));
};
