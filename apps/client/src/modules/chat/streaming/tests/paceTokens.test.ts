import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { paceTokens } from '@/modules/chat/streaming/paceTokens';

const FRAME_MS = 16;

beforeEach(() => {
  vi.useFakeTimers({
    toFake: [
      'requestAnimationFrame',
      'cancelAnimationFrame',
      'performance',
      'setTimeout',
      'clearTimeout',
    ],
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('paceTokens', () => {
  it('writes a long backlog faster than a short one', () => {
    const firstFrame = (length: number) => {
      const write = vi.fn();
      const tokens = paceTokens(write);
      tokens.add('x'.repeat(length));
      vi.advanceTimersByTime(FRAME_MS);
      const [text] = write.mock.calls[0] as [string];
      tokens.flush();
      return text.length;
    };

    expect(firstFrame(20_000)).toBeGreaterThan(10 * firstFrame(100));
  });

  it('never writes half of an emoji', () => {
    const written: string[] = [];
    const tokens = paceTokens((text) => written.push(text));

    tokens.add('🌌'.repeat(40));
    vi.advanceTimersByTime(2_000);

    expect(written.length).toBeGreaterThan(1);
    expect(written.every((text) => text.isWellFormed())).toBe(true);
    expect(written.join('')).toBe('🌌'.repeat(40));
  });

  it('finishes in a visible tab that paints no frame', async () => {
    vi.stubGlobal('requestAnimationFrame', () => 1);
    const write = vi.fn();
    const tokens = paceTokens(write);
    tokens.add('text');

    const drained = tokens.drain();
    await vi.advanceTimersByTimeAsync(10_000);
    await drained;

    expect(write).toHaveBeenCalledExactlyOnceWith('text');
  });
});
