import type { Message } from '@/libs/api/generated/model/message';
import type { ChatMessage } from '@/modules/chat/types/types';

const CHAT_ROLES: ReadonlySet<string> = new Set<ChatMessage['role']>(['user', 'assistant']);

const isChatRole = (role: string): role is ChatMessage['role'] => CHAT_ROLES.has(role);

// A Run that ended without an answer is an empty reply here, so its card still follows the prompt.
const unansweredRun = (runId: string | null): ChatMessage[] =>
  runId ? [{ id: runId, role: 'assistant', content: '', runId }] : [];

/** Drops roles the chat view can't render; the API types `role` as a plain string. */
export const mapSessionMessages = (messages: Message[]): ChatMessage[] =>
  messages.flatMap(
    ({
      id,
      role,
      content,
      tokenCount,
      model,
      estimatedCostUsd,
      runId,
      contextTokens,
      contextMessages,
      unansweredRunId,
    }) =>
      isChatRole(role)
        ? [
            {
              id,
              role,
              content,
              tokenCount,
              model,
              estimatedCostUsd,
              runId,
              contextTokens,
              contextMessages,
            },
            ...unansweredRun(unansweredRunId),
          ]
        : [],
  );
