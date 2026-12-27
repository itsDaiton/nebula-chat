import { prefersReducedMotion } from '@/shared/utils/prefersReducedMotion';

// A short reply, or one after long reasoning, arrives in one burst: it is typed out at this pace at least.
const MIN_CHARS_PER_MS = 0.24;

// A longer backlog goes faster, by this share of it each millisecond, so the text never trails far behind the stream.
const CATCH_UP_MS = 800;

// A frame that comes late (a busy page, a tab just shown again) does not spill what it missed all at once.
const LONGEST_FRAME_MS = 100;

// Past this the rest is written at once, as a tab that paints no frame would otherwise never finish.
const DRAIN_LIMIT_MS = 5_000;

const isHighSurrogate = (code: number) => code >= 0xd800 && code <= 0xdbff;

/** Writes streamed text as a steady flow, once per painted frame, however unevenly it arrives. */
export const paceTokens = (write: (text: string) => void) => {
  let backlog = '';
  let nextFrame = 0;
  let paintedAt: number | undefined;
  let onEmpty: (() => void) | undefined;

  const take = (count: number) => {
    // Never half of an emoji.
    const end = isHighSurrogate(backlog.charCodeAt(count - 1)) ? count + 1 : count;
    const text = backlog.slice(0, end);
    backlog = backlog.slice(end);
    if (text) write(text);
    if (!backlog) onEmpty?.();
  };

  const flush = () => {
    cancelAnimationFrame(nextFrame);
    nextFrame = 0;
    paintedAt = undefined;
    take(backlog.length);
  };

  const paint = (now: number) => {
    if (prefersReducedMotion()) {
      flush();
      return;
    }
    const elapsed = Math.min(now - (paintedAt ?? now - 16), LONGEST_FRAME_MS);
    paintedAt = now;
    const pace = Math.max(MIN_CHARS_PER_MS, backlog.length / CATCH_UP_MS);
    // Asked for before the write, which may end the reader and flush.
    nextFrame = requestAnimationFrame(paint);
    take(Math.max(1, Math.ceil(elapsed * pace)));
    if (!backlog) flush();
  };

  const add = (token: string) => {
    backlog += token;
    nextFrame ||= requestAnimationFrame(paint);
  };

  // Resolves once all of it is written.
  const drain = async () => {
    if (document.hidden) flush();
    if (!backlog) return;
    const limit = setTimeout(flush, DRAIN_LIMIT_MS);
    await new Promise<void>((resolve) => {
      onEmpty = resolve;
    });
    clearTimeout(limit);
    onEmpty = undefined;
  };

  return { add, flush, drain };
};
