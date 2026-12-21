import { isAppError } from '@nebula-chat/errors';
import type { QueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { CreateSessionBodyReplyMode } from '@/libs/api/generated/model/createSessionBodyReplyMode';
import { ErrorCode } from '@/libs/api/generated/model/errorCode';
import {
  invalidateMessageAllowance,
  invalidateSpendAllowance,
} from '@/modules/chat/streaming/invalidations';
import { useChatStreamStore } from '@/modules/chat/stores/useChatStreamStore';
import { useLearnedBlocksStore } from '@/modules/chat/stores/useLearnedBlocksStore';
import type { SendOptions } from '@/modules/chat/types/types';
import { resources } from '@/resources';

export const replyErrorMessage = (err: unknown): string =>
  err instanceof Error && err.message ? err.message : resources.chat.streamError;

// Each refusal shows why, and resyncs what it proved stale: an allowance read, or this tab's cached catalog.
const REFUSALS: Partial<Record<ErrorCode, (queryClient: QueryClient, send: SendOptions) => void>> =
  {
    [ErrorCode.MessageAllowanceReached]: (queryClient) => {
      useChatStreamStore.getState().markAllowanceReached('message');
      invalidateMessageAllowance(queryClient);
    },
    [ErrorCode.SpendAllowanceReached]: (queryClient) => {
      useChatStreamStore.getState().markAllowanceReached('spend');
      invalidateSpendAllowance(queryClient);
    },
    [ErrorCode.ModelRetired]: (_queryClient, { model }) =>
      useLearnedBlocksStore.getState().learnBlock(model, 'retired'),
    [ErrorCode.ModelNotAllowed]: (_queryClient, { model }) =>
      useLearnedBlocksStore.getState().learnBlock(model, 'premium'),
  };

const refusalOf = (code: ErrorCode, mode: CreateSessionBodyReplyMode, message: string) =>
  mode === 'run' && code === ErrorCode.Forbidden ? () => void toast.error(message) : REFUSALS[code];

/** Handles a send the server refused, which persisted nothing; false when the reply failed instead. */
export const handleRefusal = (err: unknown, queryClient: QueryClient, send: SendOptions) => {
  const refuse = isAppError(err) && refusalOf(err.code, send.mode, err.message);
  if (!refuse) return false;
  refuse(queryClient, send);
  return true;
};
