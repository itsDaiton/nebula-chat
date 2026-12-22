import { SESSION_TITLE_FROM_MESSAGE_LENGTH } from '@nebula-chat/contracts';
import { AppError } from '@nebula-chat/errors';
import type { QueryClient } from '@tanstack/react-query';
import { getGetMessageAllowanceQueryOptions, sendMessage } from '@/libs/api/generated/chat/chat';
import type { CreateSessionBodyReplyMode } from '@/libs/api/generated/model/createSessionBodyReplyMode';
import { ErrorCode } from '@/libs/api/generated/model/errorCode';
import type { SendMessageBody } from '@/libs/api/generated/model/sendMessageBody';
import { createSession } from '@/libs/api/generated/sessions/sessions';
import { invalidateAfterSend } from '@/modules/chat/streaming/invalidations';
import { wakeWorker } from '@/shared/utils/wakeWorker';
import { resources } from '@/resources';

// The send checks the allowance, so a capped Guest would otherwise leave an empty Session behind.
export const createChatSession = async (
  queryClient: QueryClient,
  content: string,
  replyMode: CreateSessionBodyReplyMode,
): Promise<string> => {
  const allowance = await queryClient.fetchQuery({
    ...getGetMessageAllowanceQueryOptions(),
    staleTime: 0,
  });
  if (allowance.metered && allowance.remaining === 0) {
    throw new AppError(ErrorCode.MessageAllowanceReached, resources.chat.streamError);
  }
  const title = content.slice(0, SESSION_TITLE_FROM_MESSAGE_LENGTH);
  return (await createSession({ title, replyMode })).id;
};

// Send, then subscribe (ADR-0014): the accepted send names the reply's stream, and its Run when it starts one.
export const postMessage = async (
  queryClient: QueryClient,
  sessionId: string,
  body: SendMessageBody,
) => {
  // A tab left open past the worker's idle sleep: only a browser's ping gets through the edge.
  wakeWorker();
  const sent = await sendMessage(sessionId, body);
  invalidateAfterSend(queryClient, sessionId);
  return sent;
};
