import { AppError } from '@nebula-chat/errors';
import type { QueryClient } from '@tanstack/react-query';
import { toast as sonner } from 'sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getGetMessageAllowanceQueryKey,
  getGetSpendAllowanceQueryKey,
} from '@/libs/api/generated/chat/chat';
import { ErrorCode } from '@/libs/api/generated/model/errorCode';
import { useChatStreamStore } from '@/modules/chat/stores/useChatStreamStore';
import { useLearnedBlocksStore } from '@/modules/chat/stores/useLearnedBlocksStore';
import { handleRefusal, replyErrorMessage } from '@/modules/chat/streaming/sendErrors';
import { resources } from '@/resources';
import { createTestQueryClient } from '@/test/render';

let queryClient: QueryClient;

const refuse = (code: ErrorCode, mode: 'direct' | 'run' = 'direct') =>
  handleRefusal(new AppError(code, 'Refused'), queryClient, {
    model: 'gpt-4o',
    parameters: {},
    mode,
  });

beforeEach(() => {
  vi.restoreAllMocks();
  queryClient = createTestQueryClient();
  useChatStreamStore.setState({ allowanceReached: null });
  useLearnedBlocksStore.setState({ learned: {} });
});

describe('handleRefusal', () => {
  it.each([
    [ErrorCode.MessageAllowanceReached, 'message', getGetMessageAllowanceQueryKey()],
    [ErrorCode.SpendAllowanceReached, 'spend', getGetSpendAllowanceQueryKey()],
  ] as const)('raises the wall and resyncs the read on %s, in either mode', (code, kind, key) => {
    queryClient.setQueryData<unknown>(key, {});

    expect(refuse(code)).toBe(true);
    expect(refuse(code, 'run')).toBe(true);

    expect(useChatStreamStore.getState().allowanceReached).toBe(kind);
    expect(queryClient.getQueryState(key)?.isInvalidated).toBe(true);
  });

  it.each([
    [ErrorCode.ModelRetired, 'retired'],
    [ErrorCode.ModelNotAllowed, 'premium'],
  ] as const)(
    'teaches the tab about the Model on %s, before its catalog says so',
    (code, reason) => {
      expect(refuse(code)).toBe(true);

      expect(useLearnedBlocksStore.getState().learned).toEqual({ 'gpt-4o': reason });
    },
  );

  it('says why a Run is forbidden, but leaves a forbidden Direct send a failed reply', () => {
    const toast = vi.spyOn(sonner, 'error');

    expect(refuse(ErrorCode.Forbidden)).toBe(false);
    expect(toast).not.toHaveBeenCalled();

    expect(refuse(ErrorCode.Forbidden, 'run')).toBe(true);
    expect(toast).toHaveBeenCalledWith('Refused');
  });

  it('leaves anything else a failed reply', () => {
    expect(refuse(ErrorCode.Internal, 'run')).toBe(false);
    expect(
      handleRefusal(new Error('Network down'), queryClient, {
        model: 'gpt-4o',
        parameters: {},
        mode: 'run',
      }),
    ).toBe(false);
  });
});

describe('replyErrorMessage', () => {
  it("shows the error's own message", () => {
    expect(replyErrorMessage(new Error('Network down'))).toBe('Network down');
  });

  it('falls back to the generic message for an empty or unknown error', () => {
    expect(replyErrorMessage(new Error(''))).toBe(resources.chat.streamError);
    expect(replyErrorMessage('boom')).toBe(resources.chat.streamError);
  });
});
