import { useAppearanceStore } from '@/shared/stores/appearance';

/** For motion that script drives; CSS follows the rules in `globals.css`. */
export const prefersReducedMotion = () => {
  const { motion } = useAppearanceStore.getState();
  return (
    motion === 'reduced' ||
    (motion === 'system' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  );
};
