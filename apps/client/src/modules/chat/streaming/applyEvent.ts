import type { ReplyStreamEvent } from '@nebula-chat/contracts';
import type {
  ChatMessage,
  ReplyEnd,
  RunEvent,
  SseFrame,
  StreamEventResult,
} from '@/modules/chat/types/types';
import { IDLE_REPLY } from '@/modules/chat/streaming/reply/state';
import { parseFrame } from '@/modules/chat/streaming/parse/frame';
import { applyRunEvent } from '@/modules/chat/streaming/runProgress';
import { failReply, withReply } from '@/modules/chat/streaming/reply/history';

const endReply = (history: ChatMessage[], reason?: 'cancelled'): StreamEventResult => {
  const last = history.at(-1);
  if (last?.run?.status === 'failed')
    return { history, end: { status: 'failed', error: last.content } };
  // `end`, also when the User stopped the reply: what streamed is the saved reply.
  if (reason !== 'cancelled') return { history, end: IDLE_REPLY };
  // A reply stopped before its first token persists nothing, so its empty bubble goes too; a Run's Steps stay.
  const isEmpty = last?.role === 'assistant' && last.content === '' && !last.run?.steps.length;
  const stopped: ReplyEnd = { status: 'stopped' };
  return { history: isEmpty ? history.slice(0, -1) : history, end: stopped };
};

const progressRun = (history: ChatMessage[], event: RunEvent): StreamEventResult => {
  const next = withReply(history, (last) => applyRunEvent(last, event));
  const runId = next.at(-1)?.runId;
  // A started Step shows in the thread card alone; the saved Run only changes once one finishes.
  return { history: next, ...(runId && event.type !== 'step-started' && { staleRunId: runId }) };
};

const showError = (
  history: ChatMessage[],
  { error, message }: Extract<ReplyStreamEvent, { type: 'error' }>,
): StreamEventResult => {
  const next = failReply(history, message);
  const invalidOwnKey = error === 'InvalidOwnKey' ? { invalidOwnKey: message } : {};
  // A failed Run still reports its `run-finished`, which the Inspector's Run waits on, so it reads on to `end`.
  return next.at(-1)?.run
    ? { history: next, ...invalidOwnKey }
    : { history: next, end: { status: 'failed', error: message }, ...invalidOwnKey };
};

/** The chat after one reply stream event, folded into its trailing assistant Message. */
export const applyStreamEvent = (history: ChatMessage[], frame: SseFrame): StreamEventResult => {
  const parsed = parseFrame(frame);
  if (!parsed) return { history };
  switch (parsed.type) {
    case 'token':
      return {
        history: withReply(history, (last) => ({ ...last, content: last.content + parsed.token })),
      };
    case 'usage':
      // The saved Message carries this count, so the meta row shows it now rather than after a reload.
      return {
        history: withReply(history, (last) => ({ ...last, tokenCount: parsed.totalTokens })),
      };
    case 'step-started':
    case 'step-finished':
    case 'run-finished':
      return progressRun(history, parsed);
    case 'run-waiting':
      // The question is saved as its own Message, so the reply takes its id and text.
      return {
        history: withReply(history, (last) => ({
          ...last,
          id: parsed.questionMessageId,
          content: parsed.question,
          runId: parsed.runId,
        })),
      };
    case 'error':
      return showError(history, parsed);
    case 'end':
      return endReply(history, parsed.reason);
  }
};
