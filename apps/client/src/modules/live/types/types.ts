import type { LiveEvent } from '@nebula-chat/contracts';

export type LiveChannelHandlers = {
  onEvent: (event: LiveEvent) => void;
  /** Runs on every open after the first: whatever was published in between is lost. */
  onReopen: () => void;
};
