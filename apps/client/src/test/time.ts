// useNow rounds down to a 30 s tick, so a fixture built from Date.now() needs this much slack to keep its minute.
export const TICK_MARGIN_MS = 30_000;
