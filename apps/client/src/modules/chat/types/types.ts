import type { Run } from '@/libs/api/generated/model/run';
import type { QueryClient } from '@tanstack/react-query';
import type {
  AnchorHTMLAttributes,
  ComponentProps,
  Dispatch,
  HTMLAttributes,
  ReactNode,
  Ref,
  SetStateAction,
} from 'react';
import type { ExtraProps } from 'react-markdown';
import type { ReplyStreamEvent, ReplyStreamEventType, RunEndStatus } from '@nebula-chat/contracts';
import type { useSendMessage } from '@/libs/api/generated/chat/chat';
import type { CreateSessionBodyReplyMode } from '@/libs/api/generated/model/createSessionBodyReplyMode';
import type { SendMessageBodyModel } from '@/libs/api/generated/model/sendMessageBodyModel';
import type { useCreateSession } from '@/libs/api/generated/sessions/sessions';
import type { Model } from '@/libs/api/generated/model/model';
import type { RunStep, StepGroup } from '@/modules/runs/types/types';

export type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  tokenCount?: number | null;
  /** How the Message was made; null means not available (a user Message, a Run answer or an older reply). */
  model?: string | null;
  estimatedCostUsd?: number | null;
  runId?: string | null;
  contextTokens?: number | null;
  contextMessages?: number | null;
  /** The Run producing this reply, as its stream reports it; absent for a Direct reply or a loaded Message. */
  run?: RunProgress;
};

export type RunProgressGroupProps = {
  group: StepGroup<RunStep>;
  isStreaming: boolean;
};

export type RunProgressStepProps = {
  step: RunStep;
  isStreaming: boolean;
  /** A delegate under its turn: `last` closes the rail that joins the turn's delegates. */
  rail?: 'mid' | 'last';
};

/** A Run's Steps in the order they first started, and its end status once the stream reports it. */
export type RunProgress = {
  steps: RunStep[];
  status: RunEndStatus | null;
};

/** A Run event off a reply stream, once its data has been validated. */
export type RunEvent = Extract<
  ReplyStreamEvent,
  { type: 'step-started' | 'step-finished' | 'run-finished' }
>;

export type RunCardProps = {
  runId: string;
  /** What the stream reported; it wins over the saved Run while the reply streams. */
  live?: RunProgress;
  /** The Run's stream is still open, so a Step without an end is still running. */
  isStreaming?: boolean;
};

export type RunCardState = {
  /** The User's choice per Run id; a Run without one is open while it streams. */
  expanded: Record<string, boolean>;
  setExpanded: (runId: string, isExpanded: boolean) => void;
};

export type ChatMessageProps = {
  message: ChatMessage;
  /** Re-asks the prompt this reply answered; only the newest reply offers it. */
  onRegenerate?: () => void;
  /** The reply is still arriving, so there is nothing to copy or regenerate yet. */
  isStreaming?: boolean;
  /** An Admin's view of someone else's Session: no Run controls, no regenerate. */
  readOnly?: boolean;
};

export type ChatInputProps = {
  onSendMessage: (message: string) => void;
  isLoading: boolean;
  /** Stops the streaming reply; while one streams, it replaces the send button. */
  onStop?: () => void;
};

export type ChatHistoryStreamOptions = {
  model: string;
  /** How the reply is produced; a Direct reply when omitted. */
  mode?: CreateSessionBodyReplyMode;
  messages: ChatMessage[];
  sessionId?: string;
};

/** A reply still in flight to re-attach to; it lands after the Session's loaded history. */
export type ResumeStreamOptions = {
  sessionId: string;
  streamId: string;
};

/** Where a reply rests once nothing is in flight; `idle` also covers one that finished normally. */
export type ReplyEnd =
  { status: 'idle' } | { status: 'stopped' } | { status: 'failed'; error: string };

// The newest reply's lifecycle: idle → sending → streaming → an end. `navigating` holds that end
// while a new chat moves to its Session's route, so the empty state never flashes.
export type ReplyState =
  | ReplyEnd
  | { status: 'sending'; stopRequested: boolean }
  | { status: 'streaming' }
  | { status: 'navigating'; end: ReplyEnd };

/** The chat after one stream event; `end` only when the event ends the reply. */
export type StreamEventResult = {
  history: ChatMessage[];
  end?: ReplyEnd;
  /** A Step or the Run finished, so the cached Run read the Inspector shows must refetch. */
  staleRunId?: string;
  /** The reply failed on the User's own key; the message is what to offer Settings with. */
  invalidOwnKey?: string;
};

/** Follows one reply stream: `onEvent` applies a frame, `onExpired` shows the saved reply instead. */
export type FollowStreamOptions = {
  streamId: string;
  signal: AbortSignal;
  onEvent: (frame: SseFrame) => ReplyEnd | null;
  onExpired: () => Promise<void>;
};

/** Where a followed reply lands; `isCurrent` turns false once another Session is on screen. */
export type ReplySink = {
  getHistory: () => ChatMessage[];
  setHistory: Dispatch<SetStateAction<ChatMessage[]>>;
  isCurrent: (sessionId: string) => boolean;
};

export type FollowReplyOptions = {
  onInvalidOwnKey: (message: string) => void;
  streamId: string;
  sessionId: string;
  signal: AbortSignal;
  sink: ReplySink;
};

export type CreateSessionMutation = ReturnType<typeof useCreateSession>['mutateAsync'];

export type SendMessageMutation = ReturnType<typeof useSendMessage>['mutateAsync'];

export type PostMessageOptions = {
  sessionId: string;
  content: string;
  /** Omitted on a Run send, which calls only its Agents' Models. */
  model?: SendMessageBodyModel;
};

/** How a send that never streamed ends: back to the composer, or a failed reply. */
export type SendFailure =
  | 'allowance-reached'
  | 'spend-allowance-reached'
  | 'model-retired'
  | 'model-not-allowed'
  | 'run-forbidden'
  | 'failed';

/** Where a followed reply stream got to: the last event applied, and reconnects since then. */
export type StreamCursor = {
  lastEventId: string | undefined;
  retries: number;
};

export type StopButtonProps = {
  onStop: () => void;
};

export type UseMessageHandlerProps = {
  onSendMessage: (message: string) => void;
  isLoading: boolean;
};

export type UseHandleSendMessageProps = {
  history: ChatMessage[];
  streamMessage: (params: ChatHistoryStreamOptions) => Promise<void>;
};

export type ChatMessageSkeletonProps = {
  isUser?: boolean;
};

export type ChatInputBarProps = {
  onSend: (message: string) => void;
  isLoading: boolean;
  onStop?: () => void;
};

export type ChatEmptyStateProps = {
  sessionId: string | undefined;
};

export type ContextLevel = 'normal' | 'warning' | 'critical';

export type ContextRingProps = {
  share: number;
  level: ContextLevel;
  size?: number;
  strokeWidth?: number;
};

export type ContextUsage = {
  /** The Model the numbers came from, which may differ from the composer's current pick. */
  model: Model;
  /** Tokens of the latest reply's prompt and of the reply itself. */
  used: number;
  /** The Model's context window minus the output it reserves for the reply. */
  budget: number;
  /** Used over budget, clamped to 1. */
  share: number;
  percent: number;
  level: ContextLevel;
  messagesIncluded: number;
  messagesTotal: number;
};

export type ModelPickerState = {
  isOpen: boolean;
  search: string;
  setOpen: (isOpen: boolean) => void;
  setSearch: (search: string) => void;
};

export type FavoriteModelsState = {
  favorites: string[];
  toggleFavorite: (modelId: string) => void;
};

/** What a Metered user must do to use a Premium model. */
export type ModelLock = 'sign-up' | 'verify';

/** Models a send was refused on as not allowed, which this tab's cached auth state may not show yet. */
export type PremiumModelState = {
  learned: string[];
  markPremium: (modelId: string) => void;
};

export type ModelOptionRowProps = {
  model: Model;
  // Keeps the row's cmdk value unique when the same Model is listed in two groups.
  valuePrefix: string;
  isSelected: boolean;
  isFavorite: boolean;
  /** Listed for history only: shown unavailable and never picked. */
  isRetired: boolean;
  /** Premium and closed to this Metered user: shown greyed out with what unlocks it, never picked. */
  lock: ModelLock | null;
  onSelect: (modelId: string) => void;
  onToggleFavorite: (modelId: string) => void;
};

export type ModelSelectProps = {
  selectedModel: string;
  onModelChange: (model: string) => void;
  /** The pick applies to no reply here (a Run's Agents choose their own Models). */
  disabled?: boolean;
};

export type ChatMessageListProps = {
  history: ChatMessage[];
  isStreaming: boolean;
  /** The newest reply was stopped by the User, so a note follows the thread. */
  isReplyStopped?: boolean;
  onRegenerate?: (prompt: string) => void;
  readOnly?: boolean;
};

/** Models a send was refused on as Retired, which this tab's cached catalog may not show yet. */
export type RetiredModelState = {
  learned: string[];
  markRetired: (modelId: string) => void;
};

export type ModelState = {
  selectedModel: string;
  setSelectedModel: (model: string) => void;
};

export type ChatStreamState = {
  history: ChatMessage[];
  /** `stopped` is kept in the client only: the server persists no marker. */
  reply: ReplyState;
  sessionId?: string;
  /** The reply stream being followed (or last followed): what the stop button cancels. */
  streamId: string | null;
  /** A Guest's send was refused because their message allowance is spent. */
  isMessageAllowanceReached: boolean;
  /** A verified user's send was refused because this month's spend allowance is used up. */
  isSpendAllowanceReached: boolean;
  /** The waiting Run the User just cancelled: the worker settles it after the cancel is accepted. */
  cancelledRunId: string | null;
  setHistory: Dispatch<SetStateAction<ChatMessage[]>>;
  setSessionId: (id: string | undefined) => void;
  clearAllowanceReached: () => void;
  /** A send starts: the thread shows its empty reply and the last refusal is forgotten. */
  beginSend: (history: ChatMessage[]) => void;
  /** Stop was pressed before the send named the stream. */
  requestStop: () => void;
  /** The send named the stream, which is now being followed. */
  markStreaming: (streamId: string) => void;
  /** Re-attaches to a reply in flight in an open Session. */
  beginResume: (sessionId: string, streamId: string, history: ChatMessage[]) => void;
  setReply: (reply: ReplyState) => void;
  /** A refused send goes back to the composer, with the allowance it hit if any. */
  rejectSend: (history: ChatMessage[], allowance?: AllowanceReached) => void;
  /** The routed Session is gone (a new chat): its thread and reply clear. */
  clearSession: () => void;
  /** A Session's saved Messages replace the thread; a reply still in flight keeps its state. */
  openSession: (sessionId: string, history: ChatMessage[]) => void;
  markRunCancelled: (runId: string) => void;
};

export type AllowanceReached = Partial<
  Pick<ChatStreamState, 'isMessageAllowanceReached' | 'isSpendAllowanceReached'>
>;

export type MessageState = {
  message: string;
  setMessage: (message: string) => void;
};

export type RunModeState = {
  /** A new chat's draft is to start a Run Session; a Session's own Reply mode wins once it exists. */
  isRunMode: boolean;
  toggleRunMode: () => void;
  resetRunMode: () => void;
};

/** The events a reply stream carries (`GET /api/streams/{streamId}`). */
export type SseEvent = ReplyStreamEventType;

/** One SSE event off a reply stream: its name, its raw `data` line and its stream entry id. */
export type SseFrame = {
  event: SseEvent;
  data: string;
  id?: string;
};

export type AllowanceNoticeProps = {
  title: string;
  children: ReactNode;
};

export type MarkdownContentProps = {
  content: string;
};

export type ScrollPositionState = {
  isAtBottom: boolean;
  markAtBottom: (isAtBottom: boolean) => void;
};

export type UseKeyboardHandlerProps = {
  message: string;
  isLoading: boolean;
  handleMessageSend: () => void;
};

export type ChatScrollerProps = ComponentProps<'div'> & {
  /** The element at the end of the thread: what scrolling to the newest Message reveals. */
  anchorRef?: Ref<HTMLDivElement>;
};

export type CodeBlockProps = {
  code: string;
  language: string;
};

export type RunThrottle = { timer: ReturnType<typeof setTimeout>; queued: boolean };

export type SendRefusal = {
  state: AllowanceReached;
  /** Resyncs what the refusal showed to be stale: an allowance read, or the Model's Retired mark. */
  onRefused: (queryClient: QueryClient, model: string) => void;
};

export type RunCardInput = { live?: RunProgress; saved?: Run; isStreaming: boolean };

export type PreProps = HTMLAttributes<HTMLPreElement> & ExtraProps;

export type AnchorProps = AnchorHTMLAttributes<HTMLAnchorElement> & ExtraProps;

export type CodeElementProps = { className?: string; children?: ReactNode };
