import { isAppError } from '@nebula-chat/errors';
import { ErrorCode } from '@/libs/api/generated/model/errorCode';
import { CreateSessionBodyReplyMode } from '@/libs/api/generated/model/createSessionBodyReplyMode';
import {
  invalidateMessageAllowance,
  invalidateSpendAllowance,
} from '@/modules/chat/streaming/invalidations';
import { usePremiumModelStore } from '@/modules/chat/stores/usePremiumModelStore';
import { useRetiredModelStore } from '@/modules/chat/stores/useRetiredModelStore';
import type { SendRefusal, SendFailure } from '@/modules/chat/types/types';
import { resources } from '@/resources';

export const replyErrorMessage = (err: unknown): string =>
  err instanceof Error && err.message ? err.message : resources.chat.streamError;

// Nothing is persisted for a send refused at the allowance or a forbidden Run, so both hand the message back.
export const sendFailureOf = (err: unknown, mode: CreateSessionBodyReplyMode): SendFailure => {
  if (!isAppError(err)) return 'failed';
  if (err.code === ErrorCode.MessageAllowanceReached) return 'allowance-reached';
  if (err.code === ErrorCode.SpendAllowanceReached) return 'spend-allowance-reached';
  if (err.code === ErrorCode.ModelRetired) return 'model-retired';
  if (err.code === ErrorCode.ModelNotAllowed) return 'model-not-allowed';
  return mode === CreateSessionBodyReplyMode.run && err.code === ErrorCode.Forbidden
    ? 'run-forbidden'
    : 'failed';
};

// A refused send goes back to the composer and resyncs what the refusal showed to be stale.
const SEND_REFUSALS: Partial<Record<SendFailure, SendRefusal>> = {
  'allowance-reached': {
    state: { isMessageAllowanceReached: true },
    onRefused: invalidateMessageAllowance,
  },
  'spend-allowance-reached': {
    state: { isSpendAllowanceReached: true },
    onRefused: invalidateSpendAllowance,
  },
  // A Model retired since this tab cached the catalog: the composer asks for another, as it does for one the catalog marks.
  'model-retired': {
    state: {},
    onRefused: (_queryClient, model) => useRetiredModelStore.getState().markRetired(model),
  },
  // A Premium model this tab's catalog did not flag: the picker locks it like one it did.
  'model-not-allowed': {
    state: {},
    onRefused: (_queryClient, model) => usePremiumModelStore.getState().markPremium(model),
  },
};

export const sendRefusalOf = (failure: SendFailure): SendRefusal | undefined =>
  SEND_REFUSALS[failure];
