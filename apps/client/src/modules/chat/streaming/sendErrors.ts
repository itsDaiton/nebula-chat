import { isAppError } from '@nebula-chat/errors';
import { ErrorCode } from '@/libs/api/generated/model/errorCode';
import { CreateSessionBodyReplyMode } from '@/libs/api/generated/model/createSessionBodyReplyMode';
import {
  invalidateMessageAllowance,
  invalidateSpendAllowance,
} from '@/modules/chat/streaming/invalidations';
import { useRetiredModelStore } from '@/modules/chat/stores/useRetiredModelStore';
import type { AllowanceRefusal, SendFailure } from '@/modules/chat/types/types';
import { resources } from '@/resources';

export const replyErrorMessage = (err: unknown): string =>
  err instanceof Error && err.message ? err.message : resources.chat.streamError;

// Nothing is persisted for a send refused at the allowance or a forbidden Run, so both hand the message back.
export const sendFailureOf = (err: unknown, mode: CreateSessionBodyReplyMode): SendFailure => {
  if (!isAppError(err)) return 'failed';
  if (err.code === ErrorCode.MessageAllowanceReached) return 'allowance-reached';
  if (err.code === ErrorCode.SpendAllowanceReached) return 'spend-allowance-reached';
  if (err.code === ErrorCode.ModelRetired) return 'model-retired';
  return mode === CreateSessionBodyReplyMode.run && err.code === ErrorCode.Forbidden
    ? 'run-forbidden'
    : 'failed';
};

// A send refused at an allowance goes back to the composer and refreshes that allowance's read.
const ALLOWANCE_REFUSALS: Partial<Record<SendFailure, AllowanceRefusal>> = {
  'allowance-reached': {
    state: { isMessageAllowanceReached: true },
    invalidate: invalidateMessageAllowance,
  },
  'spend-allowance-reached': {
    state: { isSpendAllowanceReached: true },
    invalidate: invalidateSpendAllowance,
  },
  // A Model retired since this tab cached the catalog: the composer asks for another, as it does for one the catalog marks.
  'model-retired': {
    state: {},
    invalidate: (_queryClient, model) => useRetiredModelStore.getState().markRetired(model),
  },
};

export const allowanceRefusalOf = (failure: SendFailure): AllowanceRefusal | undefined =>
  ALLOWANCE_REFUSALS[failure];
