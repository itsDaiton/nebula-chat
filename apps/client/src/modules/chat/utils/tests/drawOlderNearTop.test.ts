import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useChatStreamStore } from '@/modules/chat/stores/useChatStreamStore';
import { drawOlderNearTop } from '@/modules/chat/utils/drawOlderNearTop';

const ROW_PX = 100;

const drawn = () => {
  const { history, firstDrawn } = useChatStreamStore.getState();
  return history.length - firstDrawn;
};

/** A 400 px high thread that is 100 px taller for each Message drawn, scrolled to `scrollTop`. */
const attach = (scrollTop: number) => {
  const viewport = document.createElement('div');
  viewport.dataset.slot = 'chat-scroller-viewport';
  Object.defineProperties(viewport, {
    clientHeight: { value: 400 },
    scrollHeight: { get: () => drawn() * ROW_PX },
  });
  viewport.scrollTop = scrollTop;
  const detach = drawOlderNearTop(viewport.appendChild(document.createElement('div')));
  const scrollTo = (top: number) => {
    viewport.scrollTop = top;
    viewport.dispatchEvent(new Event('scroll'));
  };
  return { viewport, scrollTo, detach };
};

let thread: ReturnType<typeof attach> | undefined;

beforeEach(() => {
  vi.useFakeTimers();
  useChatStreamStore.getState().openSession(
    's1',
    Array.from({ length: 100 }, (_, index) => ({ id: `m${index}`, role: 'user', content: 'hi' })),
  );
});
afterEach(() => {
  thread?.detach?.();
  vi.useRealTimers();
});

describe('drawOlderNearTop', () => {
  it.each([0, 700])('holds what is on screen in place, resting at %i px', (scrollTop) => {
    thread = attach(scrollTop);
    vi.advanceTimersByTime(100);

    expect(drawn()).toBe(50);
    expect(thread.viewport.scrollTop).toBe(scrollTop + 20 * ROW_PX);
  });

  it('draws nothing more while the thread rests at its end', () => {
    thread = attach(2600);
    vi.advanceTimersByTime(1000);

    expect(drawn()).toBe(30);
  });

  it('waits for a scroll to end before it moves the thread', () => {
    thread = attach(2600);
    for (let top = 2500; top >= 0; top -= 100) {
      thread.scrollTo(top);
      vi.advanceTimersByTime(16);
    }
    expect(drawn()).toBe(30);

    vi.advanceTimersByTime(100);
    expect(drawn()).toBe(50);
  });

  it('waits for a held scrollbar to be let go', () => {
    thread = attach(0);
    const held = vi.spyOn(thread.viewport, 'matches').mockReturnValue(true);
    vi.advanceTimersByTime(1000);
    expect(drawn()).toBe(30);

    held.mockReturnValue(false);
    vi.advanceTimersByTime(100);
    expect(drawn()).toBe(50);
  });

  it('draws the whole thread for find in page, in place', () => {
    thread = attach(2600);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'f', ctrlKey: true }));

    expect(drawn()).toBe(100);
    expect(thread.viewport.scrollTop).toBe(2600 + 70 * ROW_PX);
  });

  it('stops once the thread is gone', () => {
    attach(0).detach?.();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home' }));
    vi.advanceTimersByTime(100);

    expect(drawn()).toBe(30);
  });
});
