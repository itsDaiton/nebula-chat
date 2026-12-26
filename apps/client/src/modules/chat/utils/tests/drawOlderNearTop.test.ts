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
    Array.from({ length: 200 }, (_, index) => ({ id: `m${index}`, role: 'user', content: 'hi' })),
  );
});
afterEach(() => {
  thread?.detach?.();
  vi.useRealTimers();
});

describe('drawOlderNearTop', () => {
  it.each([
    { place: 'near the top', scrollTop: 1500, added: 20 },
    { place: 'at the very top, going further back', scrollTop: 0, added: 100 },
  ])('holds what is on screen in place, resting $place', ({ scrollTop, added }) => {
    thread = attach(scrollTop);
    vi.advanceTimersByTime(100);

    expect(drawn()).toBe(30 + added);
    expect(thread.viewport.scrollTop).toBe(scrollTop + added * ROW_PX);
  });

  it('draws nothing more while the thread rests at its end', () => {
    thread = attach(2600);
    vi.advanceTimersByTime(1000);

    expect(drawn()).toBe(30);
  });

  it('waits for a scroll to end before it moves the thread', () => {
    thread = attach(2600);
    for (let top = 2500; top >= 100; top -= 100) {
      thread.scrollTo(top);
      vi.advanceTimersByTime(16);
    }
    expect(drawn()).toBe(30);

    vi.advanceTimersByTime(100);
    expect(drawn()).toBe(50);
  });

  it('waits for a held scrollbar to be let go', () => {
    thread = attach(100);
    const held = vi.spyOn(thread.viewport, 'matches').mockReturnValue(true);
    vi.advanceTimersByTime(1000);
    expect(drawn()).toBe(30);

    held.mockReturnValue(false);
    vi.advanceTimersByTime(100);
    expect(drawn()).toBe(50);
  });

  it('waits for a finger resting on the thread to lift', () => {
    thread = attach(100);
    const touch = (type: string, touches: unknown[]) =>
      thread?.viewport.dispatchEvent(Object.assign(new Event(type), { touches }));
    touch('touchstart', [{}]);
    vi.advanceTimersByTime(1000);
    expect(drawn()).toBe(30);

    touch('touchend', []);
    vi.advanceTimersByTime(100);
    expect(drawn()).toBe(50);
  });

  it('draws the whole thread for find in page, in place', () => {
    thread = attach(2600);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'f', ctrlKey: true }));

    expect(drawn()).toBe(200);
    expect(thread.viewport.scrollTop).toBe(2600 + 170 * ROW_PX);
  });

  it('stops once the thread is gone', () => {
    attach(0).detach?.();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home' }));
    vi.advanceTimersByTime(100);

    expect(drawn()).toBe(30);
  });
});
