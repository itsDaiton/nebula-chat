import type { ChatMessage } from '@/modules/chat/types/types';
import { EMPTY_RUN } from '@/modules/chat/streaming/runProgress';

// The chat with its trailing assistant Message updated; unchanged without one.
export const withReply = (
  history: ChatMessage[],
  update: (reply: ChatMessage) => ChatMessage,
): ChatMessage[] => {
  const last = history.at(-1);
  return last?.role === 'assistant' ? [...history.slice(0, -1), update(last)] : history;
};

// The sent messages and an empty reply for the stream to fill.
export const withEmptyReply = (messages: ChatMessage[]): ChatMessage[] => [
  ...messages,
  { id: crypto.randomUUID(), role: 'assistant', content: '' },
];

// The thread up to its last prompt, without the replies after it.
const untilLastPrompt = (history: ChatMessage[]): ChatMessage[] =>
  history.slice(0, history.findLastIndex(({ role }) => role === 'user') + 1);

// The thread ending in the prompt to answer: a new one, or for a regeneration its last one, without the old reply.
export const withPrompt = (
  history: ChatMessage[],
  content: string,
  regenerate = false,
): ChatMessage[] =>
  regenerate
    ? untilLastPrompt(history)
    : [...history, { id: crypto.randomUUID(), role: 'user', content }];

// The prompt with the id the server stored it by, which a regeneration names.
export const withSavedPrompt = (history: ChatMessage[], savedId: string): ChatMessage[] => {
  const prompt = history.findLastIndex(({ role }) => role === 'user');
  return history.map((message, index) => (index === prompt ? { ...message, savedId } : message));
};

// The server's id for the prompt a thread ends in; its own id until the server has stored it.
export const savedPromptId = (thread: ChatMessage[]): string | undefined => {
  const prompt = thread.at(-1);
  return prompt?.savedId ?? prompt?.id;
};

// The reply is saved under its stream's id, by which this thread knows it from one another tab got.
export const withSavedReply = (history: ChatMessage[], streamId: string): ChatMessage[] =>
  withReply(history, (last) => ({ ...last, savedId: streamId }));

// The thread for a reply in flight to replay into: whatever follows its prompt (an older reply, an error, a saved copy) makes way.
export const withJoinedReply = (history: ChatMessage[], streamId: string): ChatMessage[] =>
  withSavedReply(withEmptyReply(untilLastPrompt(history)), streamId);

// The Run exists from the send on, so its progress shows before the first Step.
export const startRun = (history: ChatMessage[], runId: string): ChatMessage[] =>
  withReply(history, (last) => ({ ...last, runId, run: EMPTY_RUN }));

// The error replaces the reply's text; a Run's reply is marked failed with it.
export const failReply = (history: ChatMessage[], message: string): ChatMessage[] =>
  withReply(history, (last) => {
    // A failed Run reports the `error` first, and the read stops there, before its `run-finished`.
    const run = last.run && { ...last.run, status: 'failed' as const };
    return { ...last, content: message, ...(run && { run }) };
  });

// The stream closed on the Run's question, so no `run-finished` will tell the live Run that it was cancelled.
export const cancelRun = (history: ChatMessage[], runId: string): ChatMessage[] =>
  history.map((message) =>
    message.runId === runId && message.run
      ? { ...message, run: { ...message.run, status: 'cancelled' as const } }
      : message,
  );
