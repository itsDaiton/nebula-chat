import { flushSync } from 'react-dom';
import { useChatStreamStore } from '@/modules/chat/stores/useChatStreamStore';
import { needsWholeThread } from '@/modules/chat/utils/needsWholeThread';

const STEP = 20;
/** At the very top the User wants to go further back than what is drawn. */
const STEP_AT_TOP = 100;
const SCREENS_AHEAD = 4;
const STILL_MS = 100;

/** Ref of the marker above the oldest drawn Message: draws the ones before it once the thread rests near it. */
export const drawOlderNearTop = (marker: HTMLElement | null) => {
  const viewport = marker?.closest<HTMLElement>('[data-slot=chat-scroller-viewport]');
  if (!viewport) return;

  // The thread opts out of scroll anchoring, which WebKit lacks anyway, so what is on screen is held in place here.
  const draw = (count: number) => {
    const fromEnd = viewport.scrollHeight - viewport.scrollTop;
    flushSync(() => useChatStreamStore.getState().drawOlder(count));
    viewport.scrollTop = viewport.scrollHeight - fromEnd;
  };

  let timer: ReturnType<typeof setTimeout>;
  let isTouched = false;
  // Moving the thread under a scroll would cut off a fling, and under a held finger or scrollbar would throw it elsewhere.
  const drawOnceStill = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (isTouched || viewport.matches(':active')) drawOnceStill();
      else if (viewport.scrollTop <= 0) draw(STEP_AT_TOP);
      else if (viewport.scrollTop <= SCREENS_AHEAD * viewport.clientHeight) draw(STEP);
    }, STILL_MS);
  };
  const onTouch = ({ touches }: TouchEvent) => {
    isTouched = touches.length > 0;
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (needsWholeThread(event)) draw(Infinity);
  };

  drawOnceStill();
  const listening = new AbortController();
  const options = { passive: true, signal: listening.signal };
  viewport.addEventListener('scroll', drawOnceStill, options);
  viewport.addEventListener('touchstart', onTouch, options);
  viewport.addEventListener('touchend', onTouch, options);
  viewport.addEventListener('touchcancel', onTouch, options);
  document.addEventListener('keydown', onKeyDown, options);
  return () => {
    clearTimeout(timer);
    listening.abort();
  };
};
