import type { UseQueryResult } from '@tanstack/react-query';
import type { Run } from '@/libs/api/generated/model/run';
import type { RunStatus } from '@/libs/api/generated/model/runStatus';
import type {
  AnchorHTMLAttributes,
  AriaRole,
  ComponentProps,
  Dispatch,
  HTMLAttributes,
  ReactNode,
  Ref,
  SetStateAction,
} from 'react';
import type { ExtraProps } from 'react-markdown';
import type {
  Effort,
  ModelParameters,
  ReplyStreamEvent,
  RunEndStatus,
} from '@nebula-chat/contracts';
import type { CreateSessionBodyReplyMode } from '@/libs/api/generated/model/createSessionBodyReplyMode';
import type { CappedSpendAllowance } from '@/libs/api/generated/model/cappedSpendAllowance';
import type { MeteredMessageAllowance } from '@/libs/api/generated/model/meteredMessageAllowance';
import type { Model } from '@/libs/api/generated/model/model';
import type { EffortScale } from '@/shared/types/types';
import type { RunStep } from '@/modules/runs/types/types';

export type ChatMessage = {
  id: string;
  /** The server's id for a prompt sent from this thread; `id` stays, since it keys the row on screen. */
  savedId?: string;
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

/** A Run's Steps in the order they first started, and its end status once the stream reports it. */
export type RunProgress = {
  steps: RunStep[];
  status: RunEndStatus | null;
  /** From the saved Run, which names the Intake Agents a partial answer went without. */
  brief?: Run['brief'];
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
  /** Set while the Run waits on its Clarifying question: how many Steps it has completed. */
  stepsDone?: number;
};

export type RunCardHeaderProps = {
  runId: string;
  view: RunCardView;
  /** When a streaming Run started, once its saved read says so. */
  startedAt: string | null | undefined;
};

export type RunCardToggleProps = { isExpanded: boolean; onToggle: () => void };

export type RunElapsedProps = { startedAt: string };

export type PartialAnswerNoticeProps = Pick<RunCardProps, 'runId' | 'live'>;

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

/** What a routed Session puts in the chat stores once it is read. */
export type LoadedChat = {
  history: ChatMessage[];
  /** Absent while a deploy has this client reading from a server older than it. */
  parameters: ModelParameters | undefined;
};

export type ComposerNoticeProps = { className?: string };

export type RunGuestHintProps = { id: string };

export type StoppedReplyNoteProps = {
  onRetry?: () => void;
  /** False when it was stopped before any text, so the note follows the prompt. */
  hasReply: boolean;
};

export type MessageSourceProps = Pick<ChatMessage, 'runId' | 'model'>;

export type ComposerBarProps = {
  title: string;
  description: string;
  action: ReactNode;
  role?: AriaRole;
  className?: string;
};

export type ChatInputProps = {
  /** Null while the routed Session loads: a send, or a stop, would reach the Session open before it. */
  onSend: ((message: string) => void) | null;
  isLoading: boolean;
};

export type SendOptions = {
  model: string;
  parameters: ModelParameters;
  mode: CreateSessionBodyReplyMode;
  /** Answers the thread's last prompt again, in place of its old reply. */
  regenerate?: boolean;
};

/** A reply still in flight to re-attach to; it lands after the Session's loaded history. */
export type ResumeStreamOptions = {
  sessionId: string;
  streamId: string;
  /** The Run producing the reply, null for a Direct reply. */
  runId: string | null;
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

export type FollowReplyOptions = {
  streamId: string;
  sessionId: string;
  signal: AbortSignal;
};

/** Where a followed reply stream got to: the last event applied, and reconnects since then. */
export type StreamCursor = {
  lastEventId: string | undefined;
  retries: number;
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

/** Why a Model takes no sends: it is Retired, or Premium and closed to a Guest or an unverified user. */
export type ModelBlock = 'retired' | 'sign-up' | 'verify';

/** What a refused send taught this tab about a Model, which its cached catalog may not show yet. */
export type LearnedBlocksState = {
  learned: Record<string, 'retired' | 'premium'>;
  learnBlock: (modelId: string, reason: 'retired' | 'premium') => void;
};

export type ModelOptionRowProps = {
  model: Model;
  // Keeps the row's cmdk value unique when the same Model is listed in two groups.
  valuePrefix: string;
  isSelected: boolean;
  isFavorite: boolean;
  /** A blocked Model is shown greyed out with why, and never picked. */
  block: ModelBlock | null;
  /** What is typed in the picker's search, set in bold where the label holds it. */
  query: string;
  onSelect: (modelId: string) => void;
  onToggleFavorite: (modelId: string) => void;
};

export type ModelSelectProps = {
  selectedModel: string;
  onModelChange: (model: string) => void;
  /** The pick applies to no reply here (a Run's Agents choose their own Models). */
  disabled?: boolean;
};

/** The picked Model with the effort it offers this User. */
export type OfferedEffort = { model: Model; scale: EffortScale };

export type EffortSliderProps = Pick<EffortScale, 'levels' | 'openLevels'> & {
  /** Where the thumb stands: the level set, or the one an unset effort comes to. */
  level: Effort;
  onLevelChange: (level: Effort) => void;
  describedBy?: string;
};

export type LockedEffortNoteProps = { id: string };

export type ChatMessageListProps = {
  history: ChatMessage[];
  isStreaming: boolean;
  /** The newest reply was stopped by the User, so a note follows the thread. */
  isReplyStopped?: boolean;
  onRegenerate?: (prompt: string) => void;
  readOnly?: boolean;
};

export type ChatThreadProps = Pick<ChatMessageListProps, 'isStreaming' | 'onRegenerate'> & {
  sessionId: string | undefined;
  isEmpty: boolean;
  /** The routed Session is still loading, so the store holds the one before it. */
  isOpening: boolean;
  anchorRef: React.RefObject<HTMLDivElement | null>;
};

/** The composer's draft: the picked Model and the Parameters set for it, which go out with the next Direct send. */
export type ModelState = {
  selectedModel: string;
  parameters: ModelParameters;
  pickModel: (selectedModel: string, parameters: ModelParameters) => void;
  setParameters: (parameters: ModelParameters) => void;
};

export type ChatStreamState = {
  history: ChatMessage[];
  /** Index of the oldest Message drawn: a long Session opens on its newest and draws older ones on demand. */
  firstDrawn: number;
  /** `stopped` is kept in the client only: the server persists no marker. */
  reply: ReplyState;
  sessionId?: string;
  /** The reply stream being followed (or last followed): what the stop button cancels. */
  streamId: string | null;
  /** The allowance the last send was refused at. */
  allowanceReached: AllowanceKind | null;
  /** The waiting Run the User just cancelled: the worker settles it after the cancel is accepted. */
  cancelledRunId: string | null;
  setHistory: Dispatch<SetStateAction<ChatMessage[]>>;
  setSessionId: (id: string | undefined) => void;
  /** A send starts: the thread shows its empty reply and the last refusal is forgotten. */
  beginSend: (history: ChatMessage[]) => void;
  /** Stop was pressed before the send named the stream. */
  requestStop: () => void;
  /** The send named the stream, which is now being followed. */
  markStreaming: (streamId: string) => void;
  /** Re-attaches to a reply in flight in an open Session. */
  beginResume: (sessionId: string, streamId: string, history: ChatMessage[]) => void;
  setReply: (reply: ReplyState) => void;
  /** The new Session's route has rendered, so the reply rests at the end it reached. */
  restReply: () => void;
  /** A refused send leaves the thread as it was before it. */
  rejectSend: (history: ChatMessage[], sessionId: string | undefined) => void;
  markAllowanceReached: (kind: AllowanceKind) => void;
  /** The routed Session is gone (a new chat): its thread and reply clear. */
  clearSession: () => void;
  /** A Session's saved Messages replace the thread; a reply still in flight keeps its state. */
  openSession: (sessionId: string, history: ChatMessage[]) => void;
  drawOlder: (count: number) => void;
  markRunCancelled: (runId: string) => void;
};

/** Messages for a Metered user, this month's spend for a verified one. */
export type AllowanceKind = 'message' | 'spend';

export type AllowanceRead =
  ({ kind: 'message' } & MeteredMessageAllowance) | ({ kind: 'spend' } & CappedSpendAllowance);

/** `isReadSpent` is false when only a refused send says so. `resetsAt` is absent when the read has not said, or for messages, which never reset. */
export type Allowance =
  | { status: 'left'; isLow: boolean; read: AllowanceRead }
  | { status: 'spent'; kind: AllowanceKind; isReadSpent: boolean; resetsAt?: string };

export type MessageState = {
  message: string;
  setMessage: (message: string) => void;
};

/** Why the Reply mode cannot change: a Guest, a Run waiting on its answer, or a Session that has its mode. */
export type RunModeBlock = 'guest' | 'answering' | 'locked';

export type RunModeState = {
  /** A new chat's draft is to start a Run Session; a Session's own Reply mode wins once it exists. */
  isRunMode: boolean;
  toggleRunMode: () => void;
  resetRunMode: () => void;
};

/** One SSE event off a reply stream: its name, its raw `data` line and its stream entry id. */
export type SseFrame = {
  event: string;
  data: string;
  id?: string;
};

export type MarkdownContentProps = {
  content: string;
};

export type ScrollPositionState = {
  isAtBottom: boolean;
  markAtBottom: (isAtBottom: boolean) => void;
};

export type UseKeyboardHandlerProps = {
  canSend: boolean;
  send: () => void;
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

export type RunCardInput = {
  live?: RunProgress;
  saved?: Run;
  isStreaming: boolean;
  stepsDone?: number;
};

export type RunCardView = {
  run: RunProgress | null;
  status: RunStatus | null;
  summary: string;
  /** The Orchestrator turn a streaming Run is on; 0 for any other. */
  turn: number;
};

export type PreProps = HTMLAttributes<HTMLPreElement> & ExtraProps;

export type AnchorProps = AnchorHTMLAttributes<HTMLAnchorElement> & ExtraProps;

export type CodeElementProps = { className?: string; children?: ReactNode };

export type FavoriteModelButtonProps = {
  model: Model;
  isFavorite: boolean;
  onToggleFavorite: (modelId: string) => void;
};

export type SelectedModelLabelProps = { modelId: string };

export type ChatComposerProps = ChatInputProps & {
  /** Set on an archived Session, which reads but takes no sends. */
  archivedSessionId: string | undefined;
};

export type UseReplyResumeOptions = {
  sessionId: string | undefined;
  /** The Session's reply in flight, null when there is none. */
  streamId: string | null;
  /** The Run producing that reply, null for a Direct reply. */
  runId: string | null;
  resume: (options: ResumeStreamOptions) => Promise<void>;
};

/** The part of a react-query result that a retry needs. */
export type RetryableQuery = Pick<UseQueryResult, 'error' | 'isError' | 'refetch'>;

/** The Session on screen and why it couldn't load. */
export type FailedSession = { sessionId: string | undefined; error: Error };
