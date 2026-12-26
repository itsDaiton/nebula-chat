import { flushSync } from 'react-dom';
import { useChatStreamStore } from '@/modules/chat/stores/useChatStreamStore';
import { needsWholeThread } from '@/modules/chat/utils/needsWholeThread';

const STEP = 20;
const STILL_MS = 100;

/** Ref of the marker above the oldest drawn Message: draws the ones before it while the thread rests within two screens. */
export const drawOlderNearTop = (marker: HTMLElement | null) => {
  const viewport = marker?.closest('[data-slot=chat-scroller-viewport]');
  if (!viewport) return;

  // The thread opts out of scroll anchoring, so what is on screen is held in place here.
  const draw = (count: number) => {
    const fromEnd = viewport.scrollHeight - viewport.scrollTop;
    flushSync(() => useChatStreamStore.getState().drawOlder(count));
    viewport.scrollTop = viewport.scrollHeight - fromEnd;
  };
  let timer: ReturnType<typeof setTimeout>;
  // Moving the thread under a scroll would cut off a fling, and under a held scrollbar would throw it elsewhere.
  const drawOnceStill = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (viewport.matches(':active')) drawOnceStill();
      else if (viewport.scrollTop <= 2 * viewport.clientHeight) draw(STEP);
    }, STILL_MS);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (needsWholeThread(event)) draw(Infinity);
  };

  drawOnceStill();
  viewport.addEventListener('scroll', drawOnceStill);
  document.addEventListener('keydown', onKeyDown);
  return () => {
    clearTimeout(timer);
    viewport.removeEventListener('scroll', drawOnceStill);
    document.removeEventListener('keydown', onKeyDown);
  };
};
