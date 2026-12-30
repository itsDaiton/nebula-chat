import type { QueryFilters, QueryKey } from '@tanstack/react-query';
import type { LiveEvent } from '@nebula-chat/contracts';

export type LiveChannelHandlers = {
  onEvent: (event: LiveEvent) => void;
  /** Runs on every open after the first: whatever was published in between is lost. */
  onReopen: () => void;
};

/** For each Live event, the queries one event makes stale and every query it keeps fresh. */
export type LiveQueries = {
  [Type in LiveEvent['type']]: {
    changedBy: (event: Extract<LiveEvent, { type: Type }>) => QueryKey[];
    all: QueryFilters[];
  };
};
