import { useSyncExternalStore } from 'react';

const DEFAULT_TICK_MS = 30_000;

// One stable subscribe/snapshot pair per tick length, so React never resubscribes between renders.
const clocks = new Map<
  number,
  { subscribe: (onTick: () => void) => () => void; read: () => number }
>();

const clockFor = (tickMs: number) => {
  const known = clocks.get(tickMs);
  if (known) return known;
  const clock = {
    subscribe: (onTick: () => void) => {
      const timer = setInterval(onTick, tickMs);
      return () => clearInterval(timer);
    },
    // Rounded to the tick so the snapshot is stable between ticks.
    read: () => Math.floor(Date.now() / tickMs) * tickMs,
  };
  clocks.set(tickMs, clock);
  return clock;
};

/** The current time in ms, re-read every `tickMs` (30 seconds by default) so relative times keep moving. */
export const useNow = (tickMs = DEFAULT_TICK_MS) => {
  const { subscribe, read } = clockFor(tickMs);
  return useSyncExternalStore(subscribe, read);
};
