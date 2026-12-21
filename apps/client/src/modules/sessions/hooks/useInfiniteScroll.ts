import { useCallback, useRef } from 'react';
import type { UseInfiniteScrollOptions } from '@/modules/sessions/types/types';

export const useInfiniteScroll = ({ hasMore, isLoading, onLoadMore }: UseInfiniteScrollOptions) => {
  const observerRef = useRef<IntersectionObserver | null>(null);

  const observerTarget = useCallback(
    (node: HTMLDivElement | null) => {
      observerRef.current?.disconnect();
      observerRef.current = null;

      if (!node) return;

      const observer = new IntersectionObserver(
        (entries) => {
          const [target] = entries;
          if (target.isIntersecting && hasMore && !isLoading) {
            void onLoadMore();
          }
        },
        { threshold: 0.5 },
      );
      observerRef.current = observer;
      observer.observe(node);
    },
    [hasMore, isLoading, onLoadMore],
  );

  return observerTarget;
};
